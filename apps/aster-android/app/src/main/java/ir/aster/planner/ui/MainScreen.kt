package ir.aster.planner.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Insights
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import ir.aster.planner.ui.tabs.HistoryTab
import ir.aster.planner.ui.tabs.HomeTab
import ir.aster.planner.ui.tabs.PlanTab
import ir.aster.planner.ui.tabs.ReportTab
import ir.aster.planner.ui.theme.Primary

private enum class Tab(val label: String, val icon: ImageVector) {
    Home("خانه", Icons.Default.Home),
    Plan("برنامه", Icons.Default.CalendarMonth),
    Report("گزارش", Icons.Default.Insights),
    History("تاریخچه", Icons.Default.History),
}

@Composable
fun MainScreen(vm: AppViewModel) {
    var tab by remember { mutableIntStateOf(0) }
    var showAdd by remember { mutableStateOf(false) }

    Scaffold(
        bottomBar = {
            NavigationBar {
                Tab.entries.forEachIndexed { i, t ->
                    NavigationBarItem(
                        selected = tab == i,
                        onClick = { tab = i },
                        icon = { Icon(t.icon, contentDescription = t.label) },
                        label = { Text(t.label) },
                    )
                }
            }
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showAdd = true },
                containerColor = Primary,
                contentColor = Color.White,
                modifier = Modifier.padding(bottom = 72.dp),
            ) {
                Icon(Icons.Default.Add, contentDescription = "افزودن")
            }
        },
    ) { pad ->
        Box(Modifier.fillMaxSize().padding(pad)) {
            when (tab) {
                0 -> HomeTab(vm, onOpenPlan = { tab = 1 })
                1 -> PlanTab(vm)
                2 -> ReportTab(vm)
                3 -> HistoryTab(vm)
            }
        }
    }

    if (showAdd) {
        AddTaskSheet(vm, onDismiss = { showAdd = false })
    }
}