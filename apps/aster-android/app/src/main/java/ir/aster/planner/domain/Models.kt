package ir.aster.planner.domain

data class User(val id: Long, val phone: String?, val firstName: String?, val lastName: String?)

data class Task(
    val id: String,
    val title: String,
    val subject: String?,
    val day: String,
    val estimateMin: Int?,
    val done: Boolean,
)

data class StudySession(
    val id: String,
    val subject: String,
    val source: String,
    val status: String,
    val startedAt: Long,
    val endedAt: Long?,
    val netMs: Long?,
    val pauseMs: Long,
    val openPauseAt: Long?,
    val day: String,
)

data class Totals(val netMs: Long, val manualMs: Long)

sealed class AppError(message: String) : Exception(message) {
    class Validation(msg: String) : AppError(msg)
    class Auth(msg: String) : AppError(msg)
    class Conflict(msg: String) : AppError(msg)
    class NotFound(msg: String) : AppError(msg)
}