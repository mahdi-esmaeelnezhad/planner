package ir.aster.planner.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import ir.aster.planner.domain.AppError
import ir.aster.planner.domain.AsterRepository
import ir.aster.planner.domain.StudySession
import ir.aster.planner.domain.Task
import ir.aster.planner.domain.Totals
import ir.aster.planner.domain.User
import ir.aster.planner.util.JalaliStyle
import ir.aster.planner.util.formatClock
import ir.aster.planner.util.jalaliLabel
import ir.aster.planner.util.tehranDay
import ir.aster.planner.util.weekDays
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class HomeUi(
    val greeting: String = greetingNow(),
    val todayLabel: String = "",
    val firstName: String? = null,
    val tasks: List<Task> = emptyList(),
    val todayTotal: Totals = Totals(0, 0),
    val weekTotals: Totals = Totals(0, 0),
    val active: StudySession? = null,
    val tick: Long = System.currentTimeMillis(),
    val error: String? = null,
    val busy: Boolean = false,
)

class AppViewModel(app: Application) : AndroidViewModel(app) {
    private val repo = AsterRepository(app)
    private var tickJob: Job? = null

    val loggedIn: StateFlow<Boolean?> =
        repo.userIdFlow.stateIn(viewModelScope, SharingStarted.Eagerly, null)

    private val _home = MutableStateFlow(HomeUi())
    val home: StateFlow<HomeUi> = _home.asStateFlow()

    private val _planDay = MutableStateFlow(tehranDay())
    val planDay: StateFlow<String> = _planDay.asStateFlow()

    private val _planTasks = MutableStateFlow<List<Task>>(emptyList())
    val planTasks: StateFlow<List<Task>> = _planTasks.asStateFlow()

    private val _history = MutableStateFlow<List<StudySession>>(emptyList())
    val history: StateFlow<List<StudySession>> = _history.asStateFlow()

    fun refreshAll() = viewModelScope.launch {
        val uid = repo.currentUserId() ?: return@launch
        val today = tehranDay()
        val week = weekDays(today)
        val user = repo.profile(uid)
        val tasksToday = repo.listTasks(uid, today, today)
        val todayTotals = repo.totals(uid, today, today)
        val weekTotals = repo.totals(uid, week.first(), week.last())
        val active = repo.activeSession(uid)
        _home.value = _home.value.copy(
            todayLabel = jalaliLabel(today, JalaliStyle.FullDate),
            firstName = user?.firstName,
            tasks = tasksToday,
            todayTotal = todayTotals,
            weekTotals = weekTotals,
            active = active,
            greeting = greetingNow(),
        )
        _planDay.value = today
        loadPlanDay(today)
        _history.value = repo.listSessions(uid, addDaysSafe(today, -7), today)
        manageTick(active)
    }

    private fun manageTick(active: StudySession?) {
        tickJob?.cancel()
        if (active != null && active.status == "running") {
            tickJob = viewModelScope.launch {
                while (true) {
                    delay(1000)
                    _home.value = _home.value.copy(tick = System.currentTimeMillis())
                }
            }
        }
    }

    fun loadPlanDay(day: String) = viewModelScope.launch {
        val uid = repo.currentUserId() ?: return@launch
        _planDay.value = day
        _planTasks.value = repo.listTasks(uid, day, day)
    }

    fun login(phone: String, password: String, onOk: () -> Unit) = run {
        repo.login(phone, password)
        refreshAll()
        onOk()
    }

    fun register(phone: String, first: String, last: String, password: String, onOk: () -> Unit) = run {
        repo.register(phone, first, last, password)
        refreshAll()
        onOk()
    }

    fun guest(onOk: () -> Unit) = run {
        repo.guest()
        refreshAll()
        onOk()
    }

    fun logout(onOk: () -> Unit) = viewModelScope.launch {
        repo.logout()
        onOk()
    }

    fun startStudy(subject: String) = run {
        val uid = repo.requireUserId()
        repo.startTimer(uid, subject)
        refreshAll()
    }

    fun pauseResume() = run {
        val uid = repo.requireUserId()
        val s = _home.value.active ?: return@run
        if (s.status == "running") repo.pauseTimer(uid, s.id) else repo.resumeTimer(uid, s.id)
        refreshAll()
    }

    fun finishStudy() = run {
        val uid = repo.requireUserId()
        val s = _home.value.active ?: return@run
        repo.finishTimer(uid, s.id)
        refreshAll()
    }

    fun addTask(title: String, subject: String?, day: String, estimate: Int?) = run {
        val uid = repo.requireUserId()
        repo.createTask(uid, title, subject, day, estimate)
        refreshAll()
    }

    fun toggleTask(id: String, done: Boolean) = run {
        val uid = repo.requireUserId()
        repo.toggleTask(uid, id, done)
        refreshAll()
    }

    fun timerDisplay(session: StudySession, now: Long): String {
        val until = if (session.status == "paused" && session.openPauseAt != null) session.openPauseAt else now
        val elapsed = until - session.startedAt - session.pauseMs
        return formatClock(elapsed)
    }

    private fun run(block: suspend () -> Unit) = viewModelScope.launch {
        _home.value = _home.value.copy(busy = true, error = null)
        try {
            block()
        } catch (e: AppError) {
            _home.value = _home.value.copy(error = e.message)
        } catch (e: Exception) {
            _home.value = _home.value.copy(error = "خطای غیرمنتظره")
        } finally {
            _home.value = _home.value.copy(busy = false)
        }
    }

    companion object {
        fun greetingNow(): String {
            val h = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("Asia/Tehran")).get(java.util.Calendar.HOUR_OF_DAY)
            return when {
                h < 5 -> "شب بخیر"
                h < 12 -> "صبح بخیر"
                h < 17 -> "ظهر بخیر"
                else -> "عصر بخیر"
            }
        }

        private fun addDaysSafe(day: String, n: Int): String = ir.aster.planner.util.addDays(day, n)
    }
}