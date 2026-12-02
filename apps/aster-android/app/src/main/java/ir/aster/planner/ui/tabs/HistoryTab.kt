package ir.aster.planner.ui.tabs

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import ir.aster.planner.ui.AppViewModel
import ir.aster.planner.ui.theme.Muted
import ir.aster.planner.ui.theme.NeoCard
import ir.aster.planner.util.formatDuration

@Composable
fun HistoryTab(vm: AppViewModel) {
    val sessions by vm.history.collectAsState()

    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("تاریخچه", fontWeight = FontWeight.Bold)
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
            items(sessions) { s ->
                NeoCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp)) {
                        Text(s.subject, fontWeight = FontWeight.Bold)
                        Text("${formatDuration(s.netMs ?: 0)} — ${s.day}", color = Muted)
                    }
                }
            }
        }
    }
}