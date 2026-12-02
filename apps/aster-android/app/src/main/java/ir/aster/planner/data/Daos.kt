package ir.aster.planner.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update

data class TotalsRow(val net: Long, val manual: Long)

@Dao
interface UserDao {
    @Query("SELECT * FROM users WHERE phone = :phone LIMIT 1")
    suspend fun byPhone(phone: String): UserEntity?

    @Query("SELECT * FROM users WHERE id = :id LIMIT 1")
    suspend fun byId(id: Long): UserEntity?

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(user: UserEntity): Long

    @Update
    suspend fun update(user: UserEntity)
}

@Dao
interface TaskDao {
    @Query("SELECT * FROM tasks WHERE userId = :userId AND day BETWEEN :from AND :to ORDER BY day, createdAt")
    suspend fun list(userId: Long, from: String, to: String): List<TaskEntity>

    @Query("SELECT * FROM tasks WHERE id = :id LIMIT 1")
    suspend fun byId(id: String): TaskEntity?

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(task: TaskEntity)

    @Update
    suspend fun update(task: TaskEntity)

    @Query("DELETE FROM tasks WHERE id = :id")
    suspend fun delete(id: String)
}

@Dao
interface StudySessionDao {
    @Query("SELECT * FROM study_sessions WHERE id = :id LIMIT 1")
    suspend fun byId(id: String): StudySessionEntity?

    @Query("SELECT * FROM study_sessions WHERE userId = :userId AND status != 'finished' LIMIT 1")
    suspend fun active(userId: Long): StudySessionEntity?

    @Query(
        """
        SELECT * FROM study_sessions
        WHERE userId = :userId AND day BETWEEN :from AND :to
        ORDER BY startedAt DESC
        """,
    )
    suspend fun list(userId: Long, from: String, to: String): List<StudySessionEntity>

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(session: StudySessionEntity)

    @Update
    suspend fun update(session: StudySessionEntity)

    @Query("DELETE FROM study_sessions WHERE id = :id")
    suspend fun delete(id: String)

    @Query(
        """
        SELECT COALESCE(SUM(netMs), 0) AS net,
               COALESCE(SUM(CASE WHEN source = 'manual' THEN netMs ELSE 0 END), 0) AS manual
        FROM study_sessions
        WHERE userId = :userId AND status = 'finished' AND day BETWEEN :from AND :to
        """,
    )
    suspend fun totals(userId: Long, from: String, to: String): TotalsRow
}

@Dao
interface SessionPauseDao {
    @Query("SELECT * FROM session_pauses WHERE sessionId = :sessionId ORDER BY pausedAt")
    suspend fun forSession(sessionId: String): List<SessionPauseEntity>

    @Insert
    suspend fun insert(pause: SessionPauseEntity)

    @Query("UPDATE session_pauses SET resumedAt = :at WHERE sessionId = :sessionId AND resumedAt IS NULL")
    suspend fun resumeOpen(sessionId: String, at: Long)
}