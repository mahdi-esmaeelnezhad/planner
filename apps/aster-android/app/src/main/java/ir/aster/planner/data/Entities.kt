package ir.aster.planner.data

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(tableName = "users")
data class UserEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val phone: String?,
    val firstName: String?,
    val lastName: String?,
    val passwordHash: String?,
    val createdAt: Long,
)

@Entity(
    tableName = "tasks",
    indices = [Index("userId", "day")],
)
data class TaskEntity(
    @PrimaryKey val id: String,
    val userId: Long,
    val title: String,
    val subject: String?,
    val day: String,
    val estimateMin: Int?,
    val doneAt: Long?,
    val createdAt: Long,
)

@Entity(
    tableName = "study_sessions",
    indices = [
        Index("userId", "startedAt"),
        Index("userId", "day"),
    ],
)
data class StudySessionEntity(
    @PrimaryKey val id: String,
    val userId: Long,
    val subject: String,
    val source: String,
    val status: String,
    val startedAt: Long,
    val endedAt: Long?,
    val manualPauseMs: Long,
    val netMs: Long?,
    val day: String,
    val createdAt: Long,
)

@Entity(
    tableName = "session_pauses",
    indices = [Index("sessionId")],
)
data class SessionPauseEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sessionId: String,
    val pausedAt: Long,
    val resumedAt: Long?,
)