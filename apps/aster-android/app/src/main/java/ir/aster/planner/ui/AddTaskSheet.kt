package ir.aster.planner.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import ir.aster.planner.util.SUBJECTS
import ir.aster.planner.util.tehranDay
import ir.aster.planner.util.toLatinDigits

@Composable
fun AddTaskSheet(vm: AppViewModel, onDismiss: () -> Unit) {
    var title by remember { mutableStateOf("") }
    var subject by remember { mutableStateOf(SUBJECTS.first()) }
    var estimate by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("افزودن تکلیف") },
        text = {
            Column {
                OutlinedTextField(title, { title = it }, label = { Text("عنوان") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(subject, { subject = it }, label = { Text("درس") }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
                OutlinedTextField(estimate, { estimate = it }, label = { Text("تخمین (دقیقه)") }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
            }
        },
        confirmButton = {
            TextButton(
                onClick = {
                    val est = toLatinDigits(estimate).trim().toIntOrNull()
                    vm.addTask(title.trim(), subject.trim(), tehranDay(), est)
                    onDismiss()
                },
                enabled = title.isNotBlank(),
            ) { Text("افزودن") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("انصراف") } },
    )
}