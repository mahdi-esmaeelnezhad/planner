package ir.aster.planner.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.runtime.CompositionLocalProvider
import ir.aster.planner.ui.theme.Ink
import ir.aster.planner.ui.theme.Muted
import ir.aster.planner.ui.theme.NeoPrimaryButton
import ir.aster.planner.util.toLatinDigits

@Composable
fun LoginScreen(vm: AppViewModel, onLoggedIn: () -> Unit) {
    var modeRegister by remember { mutableStateOf(false) }
    var first by remember { mutableStateOf("") }
    var last by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var pass by remember { mutableStateOf("") }
    val home by vm.home.collectAsState()
    val err = home.error

    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text("آستر", style = androidx.compose.material3.MaterialTheme.typography.headlineLarge, color = Ink)
            Text("قدم‌های کوچک، ستاره‌های درخشان", color = Muted)
            Spacer(Modifier.height(24.dp))
            if (modeRegister) {
                OutlinedTextField(first, { first = it }, label = { Text("نام") }, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(last, { last = it }, label = { Text("نام خانوادگی") }, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(8.dp))
            }
            OutlinedTextField(
                phone,
                { phone = it },
                label = { Text("موبایل") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(
                pass,
                { pass = it },
                label = { Text("رمز عبور") },
                visualTransformation = PasswordVisualTransformation(),
                modifier = Modifier.fillMaxWidth(),
            )
            err?.let { Text(it, color = androidx.compose.material3.MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp)) }
            Spacer(Modifier.height(16.dp))
            NeoPrimaryButton(
                text = if (modeRegister) "ثبت‌نام" else "ورود",
                onClick = {
                    val p = toLatinDigits(phone).replace(" ", "")
                    val pw = toLatinDigits(pass)
                    if (modeRegister) {
                        vm.register(p, first, last, pw) { onLoggedIn() }
                    } else {
                        vm.login(p, pw) { onLoggedIn() }
                    }
                },
                modifier = Modifier.fillMaxWidth(),
                enabled = phone.isNotBlank() && pass.length >= 6,
            )
            TextButton(onClick = { modeRegister = !modeRegister }) {
                Text(if (modeRegister) "حساب داری؟ ورود" else "ثبت‌نام جدید")
            }
            TextButton(onClick = { vm.guest { onLoggedIn() } }) {
                Text("ادامه به‌صورت مهمان")
            }
        }
    }
}