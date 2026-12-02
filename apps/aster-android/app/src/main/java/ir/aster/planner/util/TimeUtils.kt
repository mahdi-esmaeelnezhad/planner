package ir.aster.planner.util

import android.icu.text.DateFormat
import android.icu.text.SimpleDateFormat
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Date
import java.util.Locale

private val tehran = ZoneId.of("Asia/Tehran")
private val dayFmt = DateTimeFormatter.ofPattern("yyyy-MM-dd")
fun tehranDay(epochMs: Long = System.currentTimeMillis()): String =
    LocalDate.ofInstant(java.time.Instant.ofEpochMilli(epochMs), tehran).format(dayFmt)

fun addDays(day: String, n: Int): String {
    val d = LocalDate.parse(day)
    return d.plusDays(n.toLong()).format(dayFmt)
}

/** Saturday → Friday */
fun weekDays(day: String): List<String> {
    val d = LocalDate.parse(day)
    val dow = d.dayOfWeek.value % 7
    val start = d.minusDays(((dow + 1) % 7).toLong())
    return (0 until 7).map { i -> start.plusDays(i.toLong()).format(dayFmt) }
}

fun jalaliLabel(day: String, style: JalaliStyle): String {
    val ms = LocalDate.parse(day).atTime(12, 0).atZone(tehran).toInstant().toEpochMilli()
    val date = Date(ms)
    val locale = Locale("fa", "IR")
    val fmt = when (style) {
        JalaliStyle.FullDate -> DateFormat.getDateInstance(DateFormat.MEDIUM, locale)
        JalaliStyle.WeekdayLong -> SimpleDateFormat("EEEE", locale)
        JalaliStyle.WeekdayShort -> SimpleDateFormat("EEEEE", locale)
        JalaliStyle.MonthDay -> SimpleDateFormat("d MMMM", locale)
        JalaliStyle.DayOnly -> SimpleDateFormat("d", locale)
    }
    return fmt.format(date)
}

enum class JalaliStyle {
    FullDate,
    WeekdayLong,
    WeekdayShort,
    MonthDay,
    DayOnly,
}

fun formatDuration(ms: Long): String {
    val totalMin = (ms.coerceAtLeast(0) / 60_000).toInt()
    val h = totalMin / 60
    val m = totalMin % 60
    fun fa(n: Int) = n.toPersianDigits()
    return when {
        h == 0 -> "${fa(m)} دقیقه"
        m == 0 -> "${fa(h)} ساعت"
        else -> "${fa(h)} ساعت و ${fa(m)} دقیقه"
    }
}

fun formatClock(ms: Long): String {
    val s = (ms.coerceAtLeast(0) / 1000).toInt()
    fun pad(n: Int) = n.toString().padStart(2, '0')
    return "${pad(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}"
}

private val persianDigits = charArrayOf('۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹')

fun Int.toPersianDigits(): String = toString().map { if (it.isDigit()) persianDigits[it - '0'] else it }.joinToString("")

fun String.toLatinDigits(): String =
    map { ch ->
        when (ch) {
            in '۰'..'۹' -> ('0' + (ch - '۰')).toString()
            in '٠'..'٩' -> ('0' + (ch - '٠')).toString()
            else -> ch.toString()
        }
    }.joinToString("")

fun normalizePhone(raw: String): String? {
    val phone = raw.toLatinDigits().replace(Regex("[\\s-]"), "").replace("^\\+98".toRegex(), "0")
    return if (Regex("^09\\d{9}$").matches(phone)) phone else null
}

fun newId(): String = java.util.UUID.randomUUID().toString()

val SUBJECTS = listOf(
    "ریاضی", "فیزیک", "شیمی", "زیست", "ادبیات", "عربی", "دینی", "زبان انگلیسی",
)