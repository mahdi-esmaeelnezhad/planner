package ir.aster.planner.domain

import android.content.Context
import ir.aster.planner.data.AsterDatabase
import ir.aster.planner.data.SessionPauseEntity
import ir.aster.planner.data.SessionPrefs
import ir.aster.planner.data.StudySessionEntity
import ir.aster.planner.data.TaskEntity
import ir.aster.planner.data.UserEntity
import ir.aster.planner.util.addDays
import ir.aster.planner.util.newId
import ir.aster.planner.util.normalizePhone
import ir.aster.planner.util.tehranDay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first

class AsterRepository(context: Context) {
    private val db = AsterDatabase.get(context)
    private val prefs = SessionPrefs(context)
    private val users = db.userDao()
    private val tasks = db.taskDao()
    private val sessions = db.studySessionDao()
    private val pauses = db.sessionPauseDao()

    val userIdFlow: Flow<Long?> = prefs.userId

    suspend fun currentUserId(): Long? = prefs.userId.first()

    suspend fun requireUserId(): Long {
        val id = currentUserId() ?: throw AppError.Auth("ابتدا وارد شو")
        return id
    }

    suspend fun register(phone: String, firstName: String, lastName: String, password: String): User {
        if (password.length < 6) throw AppError.Validation("رمز عبور حداقل ۶ کاراکتر باشد")
        val p = normalizePhone(phone) ?: throw AppError.Validation("شماره موبایل معتبر نیست")
        val existing = users.byPhone(p)
        if (existing?.passwordHash != null) throw AppError.Conflict("این شماره قبلاً ثبت شده است")
        val hash = PasswordHasher.hash(password)
        val id = if (existing != null) {
            users.update(
                existing.copy(
                    firstName = firstName.trim(),
                    lastName = lastName.trim(),
                    passwordHash = hash,
                ),
            )
            existing.id
        } else {
            users.insert(
                UserEntity(
                    phone = p,
                    firstName = firstName.trim(),
                    lastName = lastName.trim(),
                    passwordHash = hash,
                    createdAt = System.currentTimeMillis(),
                ),
            )
        }
        prefs.setUserId(id)
        return User(id, p, firstName.trim(), lastName.trim())
    }

    suspend fun login(phone: String, password: String): User {
        val p = normalizePhone(phone) ?: throw AppError.Validation("شماره موبایل معتبر نیست")
        val row = users.byPhone(p) ?: throw AppError.Auth("شماره یا رمز عبور اشتباه است")
        val hash = row.passwordHash ?: throw AppError.Auth("شماره یا رمز عبور اشتباه است")
        if (!PasswordHasher.verify(password, hash)) throw AppError.Auth("شماره یا رمز عبور اشتباه است")
        prefs.setUserId(row.id)
        return User(row.id, row.phone, row.firstName, row.lastName)
    }

    suspend fun guest(): User {
        val id = users.insert(UserEntity(phone = null, firstName = null, lastName = null, passwordHash = null, createdAt = System.currentTimeMillis()))
        prefs.setUserId(id)
        return User(id, null, null, null)
    }

    suspend fun logout() = prefs.clear()

    suspend fun profile(userId: Long): User? {
        val row = users.byId(userId) ?: return null
        return User(row.id, row.phone, row.firstName, row.lastName)
    }

    suspend fun listTasks(userId: Long, from: String, to: String): List<Task> =
        tasks.list(userId, from, to).map(::toTask)

    suspend fun createTask(userId: Long, title: String, subject: String?, day: String, estimateMin: Int?): Task {
        val id = newId()
        tasks.insert(
            TaskEntity(
                id = id,
                userId = userId,
                title = title.trim(),
                subject = subject?.trim()?.ifEmpty { null },
                day = day,
                estimateMin = estimateMin,
                doneAt = null,
                createdAt = System.currentTimeMillis(),
            ),
        )
        return toTask(tasks.byId(id)!!)
    }

    suspend fun toggleTask(userId: Long, id: String, done: Boolean) {
        val row = tasks.byId(id) ?: throw AppError.NotFound("تکلیف پیدا نشد")
        if (row.userId != userId) throw AppError.Conflict("شناسه نامعتبر")
        tasks.update(row.copy(doneAt = if (done) (row.doneAt ?: System.currentTimeMillis()) else null))
    }

    suspend fun moveTask(userId: Long, id: String, day: String) {
        val row = tasks.byId(id) ?: throw AppError.NotFound("تکلیف پیدا نشد")
        if (row.userId != userId) throw AppError.Conflict("شناسه نامعتبر")
        if (row.doneAt != null) throw AppError.Conflict("تکلیف انجام‌شده جابه‌جا نمی‌شود")
        tasks.update(row.copy(day = day))
    }

    suspend fun deleteTask(userId: Long, id: String) {
        val row = tasks.byId(id) ?: throw AppError.NotFound("تکلیف پیدا نشد")
        if (row.userId != userId) throw AppError.Conflict("شناسه نامعتبر")
        tasks.delete(id)
    }

    suspend fun activeSession(userId: Long): StudySession? =
        sessions.active(userId)?.let { enrich(it) }

    suspend fun startTimer(userId: Long, subject: String): StudySession {
        if (sessions.active(userId) != null) throw AppError.Conflict("یک جلسه باز داری؛ اول آن را تمام کن")
        val now = System.currentTimeMillis()
        val id = newId()
        val entity = StudySessionEntity(
            id = id,
            userId = userId,
            subject = subject.trim(),
            source = "timer",
            status = "running",
            startedAt = now,
            endedAt = null,
            manualPauseMs = 0,
            netMs = null,
            day = tehranDay(now),
            createdAt = now,
        )
        sessions.insert(entity)
        return enrich(entity)
    }

    suspend fun pauseTimer(userId: Long, id: String): StudySession {
        val row = requireSession(userId, id)
        if (row.status == "running") {
            pauses.insert(SessionPauseEntity(sessionId = id, pausedAt = System.currentTimeMillis(), resumedAt = null))
            sessions.update(row.copy(status = "paused"))
        }
        return enrich(sessions.byId(id)!!)
    }

    suspend fun resumeTimer(userId: Long, id: String): StudySession {
        val row = requireSession(userId, id)
        if (row.status == "paused") {
            pauses.resumeOpen(id, System.currentTimeMillis())
            sessions.update(row.copy(status = "running"))
        }
        return enrich(sessions.byId(id)!!)
    }

    suspend fun finishTimer(userId: Long, id: String): StudySession {
        val row = requireSession(userId, id)
        if (row.status == "finished") return enrich(row)
        val now = System.currentTimeMillis()
        pauses.resumeOpen(id, now)
        val pauseMs = closedPauseMs(pauses.forSession(id))
        val net = (now - row.startedAt - pauseMs).coerceAtLeast(0)
        sessions.update(row.copy(status = "finished", endedAt = now, netMs = net))
        return enrich(sessions.byId(id)!!)
    }

    suspend fun listSessions(userId: Long, from: String, to: String): List<StudySession> =
        sessions.list(userId, from, to).map { enrich(it) }

    suspend fun totals(userId: Long, from: String, to: String): Totals {
        val row = sessions.totals(userId, from, to)
        return Totals(row.net, row.manual)
    }

    suspend fun studiedBySubject(userId: Long, day: String): Map<String, Long> {
        val list = sessions.list(userId, day, day).filter { it.status == "finished" }
        return list.groupBy { it.subject }.mapValues { (_, rows) -> rows.sumOf { it.netMs ?: 0L } }
    }

    private suspend fun requireSession(userId: Long, id: String): StudySessionEntity {
        val row = sessions.byId(id) ?: throw AppError.NotFound("جلسه پیدا نشد")
        if (row.userId != userId) throw AppError.Conflict("شناسه نامعتبر")
        return row
    }

    private suspend fun enrich(row: StudySessionEntity): StudySession {
        val pauseRows = if (row.source == "timer") pauses.forSession(row.id) else emptyList()
        val open = pauseRows.firstOrNull { it.resumedAt == null }
        val pauseMs = if (row.source == "timer") closedPauseMs(pauseRows) else row.manualPauseMs
        return StudySession(
            id = row.id,
            subject = row.subject,
            source = row.source,
            status = row.status,
            startedAt = row.startedAt,
            endedAt = row.endedAt,
            netMs = row.netMs,
            pauseMs = pauseMs,
            openPauseAt = open?.pausedAt,
            day = row.day,
        )
    }

    private fun closedPauseMs(rows: List<SessionPauseEntity>): Long =
        rows.sumOf { p -> if (p.resumedAt == null) 0L else p.resumedAt - p.pausedAt }

    private fun toTask(row: TaskEntity) = Task(
        id = row.id,
        title = row.title,
        subject = row.subject,
        day = row.day,
        estimateMin = row.estimateMin,
        done = row.doneAt != null,
    )
}