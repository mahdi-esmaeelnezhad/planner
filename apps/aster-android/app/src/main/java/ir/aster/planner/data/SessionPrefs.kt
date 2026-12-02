package ir.aster.planner.data

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.sessionDataStore by preferencesDataStore("aster_session")

class SessionPrefs(private val context: Context) {
    private val userIdKey = longPreferencesKey("user_id")

    val userId: Flow<Long?> =
        context.sessionDataStore.data.map { prefs ->
            prefs[userIdKey]
        }

    suspend fun setUserId(id: Long) {
        context.sessionDataStore.edit { it[userIdKey] = id }
    }

    suspend fun clear() {
        context.sessionDataStore.edit { it.remove(userIdKey) }
    }
}