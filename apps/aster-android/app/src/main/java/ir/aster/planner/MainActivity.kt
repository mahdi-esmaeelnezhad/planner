package ir.aster.planner

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import ir.aster.planner.ui.AppViewModel
import ir.aster.planner.ui.LoginScreen
import ir.aster.planner.ui.MainScreen
import ir.aster.planner.ui.theme.AsterTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            AsterTheme { AsterRoot() }
        }
    }
}

@Composable
private fun AsterRoot() {
    val vm: AppViewModel = viewModel()
    val loggedIn by vm.loggedIn.collectAsState()

    when (loggedIn) {
        null -> Box(Modifier.fillMaxSize())
        false -> LoginScreen(vm) { /* flow picks up loggedIn */ }
        true -> {
            LaunchedEffect(Unit) { vm.refreshAll() }
            MainScreen(vm)
        }
    }
}