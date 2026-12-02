package ir.aster.planner.ui.tabs

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import ir.aster.planner.ui.AppViewModel
import ir.aster.planner.ui.theme.NeoCard
import ir.aster.planner.util.JalaliStyle
import ir.aster.planner.util.jalaliLabel
import ir.aster.planner.util.tehranDay
import ir.aster.planner.util.weekDays

@Composable
fun PlanTab(vm: AppViewModel) {
    val day by vm.planDay.collectAsState()
    val tasks by vm.planTasks.collectAsState()
    val today = tehranDay()
    val week = weekDays(day)

    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("برنامه", fontWeight = FontWeight.Bold, modifier = Modifier.padding(bottom = 8.dp))
        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            items(week) { d ->
                FilterChip(
                    selected = d == day,
                    onClick = { vm.loadPlanDay(d) },
                    label = {
                        Text("${jalaliLabel(d, JalaliStyle.WeekdayShort)} ${jalaliLabel(d, JalaliStyle.DayOnly)}")
                    },
                )
            }
        }
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 12.dp)) {
            items(tasks) { task ->
                NeoCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp)) {
                        Text(task.title, fontWeight = FontWeight.Bold)
                        task.subject?.let { Text(it) }
                        if (!task.done && dAtOrAfter(today, task.day)) {
                            androidx.compose.material3.TextButton(onClick = { vm.toggleTask(task.id, true) }) {
                                Text("انجام شد")
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun dAtOrAfter(today: String, day: String): Boolean = day >= today