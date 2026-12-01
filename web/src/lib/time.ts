export const TEHRAN_TZ = "Asia/Tehran";

// Iran has had no DST since 2022, so the offset is fixed.
const TEHRAN_OFFSET = "+03:30";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TEHRAN_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function tehranDay(ms: number): string {
  return dayFormatter.format(new Date(ms));
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Saturday-to-Friday week containing `day`. */
export function weekDays(day: string): string[] {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay();
  const start = addDays(day, -((dow + 1) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function tehranTimestamp(day: string, hhmm: string): number {
  return Date.parse(`${day}T${hhmm}:00${TEHRAN_OFFSET}`);
}

export function jalaliLabel(day: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { timeZone: TEHRAN_TZ, ...opts }).format(
    new Date(`${day}T12:00:00${TEHRAN_OFFSET}`),
  );
}

const jalaliDayOfMonth = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { timeZone: TEHRAN_TZ, day: "numeric" });

function dayOfJalaliMonth(day: string): number {
  return Number(jalaliDayOfMonth.format(new Date(`${day}T12:00:00${TEHRAN_OFFSET}`)));
}

/** First and last day of the Jalali month containing `day`. */
export function jalaliMonthRange(day: string): [string, string] {
  const start = addDays(day, 1 - dayOfJalaliMonth(day));
  let end = addDays(start, 28);
  while (dayOfJalaliMonth(addDays(end, 1)) !== 1) end = addDays(end, 1);
  return [start, end];
}

export function formatDuration(ms: number): string {
  const totalMin = Math.floor(Math.max(0, ms) / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  const fa = (n: number) => n.toLocaleString("fa-IR");
  if (h === 0) return `${fa(m)} دقیقه`;
  if (m === 0) return `${fa(h)} ساعت`;
  return `${fa(h)} ساعت و ${fa(m)} دقیقه`;
}

/** Same as {@link formatDuration} — full words instead of «س» / «د». */
export function formatShort(ms: number): string {
  return formatDuration(ms);
}

export function formatClock(ms: number): string {
  const s = Math.floor(Math.max(0, ms) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function toLatinDigits(v: string): string {
  return v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** نمایش اعداد با ارقام فارسی؛ ورودی لاتین/عربی را یکسان می‌کند. */
export function toPersianDigits(v: string): string {
  return toLatinDigits(v).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/** فقط رقم (با حفظ فاصله اختیاری) و نمایش فارسی — برای فیلدهای عددی. */
export function persianDigitInput(raw: string, { spaces = false } = {}): string {
  let s = toLatinDigits(raw);
  s = spaces ? s.replace(/[^\d\s]/g, "") : s.replace(/\D/g, "");
  return toPersianDigits(s);
}

/** ارقام را فارسی می‌کند؛ حروف و سایر کاراکترها دست‌نخورده می‌مانند. */
export function persianDigitsInText(raw: string): string {
  return toLatinDigits(raw).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}
