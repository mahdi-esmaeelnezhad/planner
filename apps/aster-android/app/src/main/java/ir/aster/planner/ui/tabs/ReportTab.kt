package ir.aster.planner.ui.tabs

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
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
fun ReportTab(vm: AppViewModel) {
    val home by vm.home.collectAsState()
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("گزارش", fontWeight = FontWeight.Bold)
        NeoCard(Modifier.padding(top = 12.dp)) {
            Column(Modifier.padding(16.dp)) {
                Text("امروز", fontWeight = FontWeight.SemiBold)
                Text(formatDuration(home.todayTotal.netMs), color = Muted)
            }
        }
        NeoCard(Modifier.padding(top = 12.dp)) {
            Column(Modifier.padding(16.dp)) {
                Text("این هفته", fontWeight = FontWeight.SemiBold)
                Text(formatDuration(home.weekTotals.netMs), color = Muted)
                if (home.weekTotals.manualMs > 0) {
                    Text("${formatDuration(home.weekTotals.manualMs)} خوداظهاری", color = Muted)
                }
            }
        }
    }
}