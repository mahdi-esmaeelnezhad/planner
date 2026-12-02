package ir.aster.planner.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Ink = Color(0xFF1F1D36)
val Muted = Color(0xFF8B89A6)
val Primary = Color(0xFF7B6CF6)
val PrimaryDark = Color(0xFF6E5FE6)
val SurfaceNeo = Color(0xFFE8ECF4)
val AccentSurface = Color(0xFFE0DCF5)
val Mint = Color(0xFF3FB884)
val Danger = Color(0xFFE5484D)

private val scheme = lightColorScheme(
    primary = Primary,
    onPrimary = Color.White,
    background = SurfaceNeo,
    surface = SurfaceNeo,
    onBackground = Ink,
    onSurface = Ink,
)

@Composable
fun AsterTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = scheme, content = content)
}