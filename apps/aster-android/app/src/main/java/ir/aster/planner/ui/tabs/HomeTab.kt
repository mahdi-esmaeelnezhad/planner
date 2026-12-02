package ir.aster.planner.ui.tabs

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.aster.planner.ui.AppViewModel
import ir.aster.planner.ui.theme.Ink
import ir.aster.planner.ui.theme.Muted
import ir.aster.planner.ui.theme.NeoCard
import ir.aster.planner.ui.theme.NeoPrimaryButton
import ir.aster.planner.ui.theme.Primary
import ir.aster.planner.util.SUBJECTS
import ir.aster.planner.util.formatDuration
import ir.aster.planner.util.toPersianDigits

@Composable
fun HomeTab(vm: AppViewModel, onOpenPlan: () -> Unit) {
    val state by vm.home.collectAsState()
    var startDialog by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Text(
                "${state.greeting}${state.firstName?.let { "، $it" } ?: ""}",
                color = Muted,
                fontSize = 13.sp,
            )
            Text(state.todayLabel, fontWeight = FontWeight.Bold, fontSize = 20.sp, color = Ink)
        }

        item {
            NeoCard(modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    val active = state.active
                    if (active != null) {
                        Text(
                            if (active.status == "paused") "متوقف شده" else "در حال مطالعه",
                            color = Primary,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                        Text(active.subject, fontWeight = FontWeight.Bold, fontSize = 20.sp, color = Primary)
                        Text(
                            vm.timerDisplay(active, state.tick),
                            fontSize = 36.sp,
                            fontWeight = FontWeight.Medium,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            NeoPrimaryButton("پایان جلسه", { vm.finishStudy() }, Modifier.weight(1f), !state.busy)
                            NeoPrimaryButton(
                                if (active.status == "paused") "ادامه" else "استراحت",
                                { vm.pauseResume() },
                                Modifier.weight(1f),
                                !state.busy,
                            )
                        }
                    } else {
                        val total = state.tasks.size
                        val done = state.tasks.count { it.done }
                        val focus = state.tasks.firstOrNull { !it.done }
                        Text(
                            focus?.subject ?: focus?.title ?: if (total > 0) "همه رو تموم کردی!" else "امروز چی می‌خونی؟",
                            fontWeight = FontWeight.Bold,
                            fontSize = 18.sp,
                            color = Primary,
                        )
                        Text(
                            if (total > 0) "تمرکز امروز: ${done.toPersianDigits()} از ${total.toPersianDigits()} تکلیف"
                            else "یه درس انتخاب کن و تایمر رو روشن کن",
                            color = Muted,
                            fontSize = 12.sp,
                        )
                        LinearProgressIndicator(
                            progress = { if (total == 0) 0f else done.toFloat() / total },
                            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                            color = Primary,
                        )
                        NeoPrimaryButton("شروع مطالعه", { startDialog = true }, Modifier.fillMaxWidth())
                    }
                    state.error?.let { Text(it, color = Color(0xFFE5484D), fontSize = 12.sp) }
                }
            }
        }

        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("برنامه‌ی امروز", fontWeight = FontWeight.Bold, fontSize = 18.sp)
                TextButton(onOpenPlan) { Text("همه") }
            }
        }

        items(state.tasks) { task ->
            NeoCard(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Column(Modifier.weight(1f)) {
                        Text(task.title, fontWeight = FontWeight.Bold, color = if (task.done) Muted else Ink)
                        task.subject?.let { Text(it, fontSize = 12.sp, color = Muted) }
                    }
                    TextButton(onClick = { vm.toggleTask(task.id, !task.done) }) {
                        Text(if (task.done) "بازگرد" else "انجام شد")
                    }
                }
            }
        }

        item {
            NeoCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(12.dp)) {
                    Text("مطالعه‌ی این هفته", fontWeight = FontWeight.Bold)
                    Text("تا الان ${formatDuration(state.weekTotals.netMs)} درس خوندی", color = Muted, fontSize = 12.sp)
                }
            }
        }
    }

    if (startDialog) {
        var subject by remember { mutableStateOf(SUBJECTS.first()) }
        AlertDialog(
            onDismissRequest = { startDialog = false },
            title = { Text("شروع جلسه") },
            text = {
                OutlinedTextField(subject, { subject = it }, label = { Text("درس") }, modifier = Modifier.fillMaxWidth())
            },
            confirmButton = {
                TextButton(onClick = {
                    vm.startStudy(subject)
                    startDialog = false
                }) { Text("شروع") }
            },
            dismissButton = { TextButton(onClick = { startDialog = false }) { Text("انصراف") } },
        )
    }
}