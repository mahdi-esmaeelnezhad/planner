package ir.aster.planner.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        UserEntity::class,
        TaskEntity::class,
        StudySessionEntity::class,
        SessionPauseEntity::class,
    ],
    version = 1,
    exportSchema = false,
)
abstract class AsterDatabase : RoomDatabase() {
    abstract fun userDao(): UserDao
    abstract fun taskDao(): TaskDao
    abstract fun studySessionDao(): StudySessionDao
    abstract fun sessionPauseDao(): SessionPauseDao

    companion object {
        @Volatile
        private var instance: AsterDatabase? = null

        fun get(context: Context): AsterDatabase =
            instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    AsterDatabase::class.java,
                    "aster.db",
                ).build().also { instance = it }
            }
    }
}