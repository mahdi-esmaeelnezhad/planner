/**
 * کاربر تست با داده نمونه. Usage: node scripts/seed-test-user.mjs
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.ASTER_DB_PATH ?? path.join(__dirname, "..", "data", "aster.db");

const TEST_PHONE = "09123456789";
const TEST_PASSWORD = "123456";
const TEST_FIRST = "کاربر";
const TEST_LAST = "تست";

const SUBJECTS = ["ریاضی", "فیزیک", "شیمی", "زیست", "ادبیات", "عربی", "دینی", "زبان انگلیسی"];
const TEHRAN_OFFSET = "+03:30";

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" });
const today = dayFmt.format(new Date());

function shift(day, n) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

function tehranTs(day, hhmm) {
  return Date.parse(`${day}T${hhmm}:00${TEHRAN_OFFSET}`);
}

function uid() {
  return crypto.randomUUID();
}

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

const existing = db.prepare("SELECT id FROM users WHERE phone = ?").get(TEST_PHONE);
let userId = existing?.id;

if (!userId) {
  const info = db
    .prepare(
      `INSERT INTO users (phone, first_name, last_name, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(TEST_PHONE, TEST_FIRST, TEST_LAST, hashPassword(TEST_PASSWORD), Date.now());
  userId = Number(info.lastInsertRowid);
  console.log("کاربر جدید ساخته شد.");
} else {
  db.prepare("UPDATE users SET first_name = ?, last_name = ?, password_hash = ? WHERE id = ?").run(
    TEST_FIRST,
    TEST_LAST,
    hashPassword(TEST_PASSWORD),
    userId,
  );
  db.prepare("DELETE FROM session_pauses WHERE session_id IN (SELECT id FROM study_sessions WHERE user_id = ?)").run(
    userId,
  );
  db.prepare("DELETE FROM study_sessions WHERE user_id = ?").run(userId);
  db.prepare("DELETE FROM tasks WHERE user_id = ?").run(userId);
  console.log("کاربر موجود؛ داده‌های قبلی پاک و دوباره پر شد.");
}

const insertSession = db.prepare(
  `INSERT INTO study_sessions
     (id, user_id, subject, source, status, started_at, ended_at, manual_pause_ms, net_ms, day, created_at)
   VALUES (?, ?, ?, ?, 'finished', ?, ?, ?, ?, ?, ?)`,
);

const insertTask = db.prepare(
  `INSERT INTO tasks (id, user_id, title, subject, day, estimate_min, done_at, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);

const now = Date.now();
let sessionCount = 0;

for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
  const day = shift(today, -dayOffset);
  const sessionsToday = 1 + (dayOffset % 3);
  for (let j = 0; j < sessionsToday; j++) {
    const subject = SUBJECTS[(dayOffset + j) % SUBJECTS.length];
    const startH = 8 + j * 3;
    const durationMin = 45 + ((dayOffset + j) % 4) * 20;
    const pauseMin = (dayOffset + j) % 5 === 0 ? 10 : 5;
    const start = tehranTs(day, `${String(startH).padStart(2, "0")}:30`);
    const end = start + durationMin * 60_000;
    const net = end - start - pauseMin * 60_000;
    const source = j % 2 === 0 ? "timer" : "manual";
    insertSession.run(
      uid(),
      userId,
      subject,
      source,
      start,
      end,
      source === "manual" ? pauseMin * 60_000 : 0,
      net,
      day,
      now - dayOffset * 86_400_000,
    );
    sessionCount++;
  }
}

const taskTitles = [
  "تمرین فصل ۳",
  "مرور نکات کنکور",
  "حل تست زمان‌دار",
  "خلاصه‌نویسی",
  "مشق کلاس",
  "پاسخنامه و تحلیل",
];

let taskCount = 0;
for (let dayOffset = -2; dayOffset <= 5; dayOffset++) {
  const day = shift(today, dayOffset);
  const n = 2 + (Math.abs(dayOffset) % 3);
  for (let i = 0; i < n; i++) {
    const subject = SUBJECTS[(dayOffset + i + 3) % SUBJECTS.length];
    const done = dayOffset < 0 || (dayOffset === 0 && i === 0);
    insertTask.run(
      uid(),
      userId,
      taskTitles[((dayOffset + i) % taskTitles.length + taskTitles.length) % taskTitles.length],
      subject,
      day,
      30 + (i % 4) * 15,
      done ? tehranTs(day, "14:00") : null,
      now,
    );
    taskCount++;
  }
}

db.close();

console.log("");
console.log("── حساب تست ──");
console.log(`شماره (نمایش فارسی): ۰۹۱۲۳۴۵۶۷۸۹`);
console.log(`شماره (لاتین): ${TEST_PHONE}`);
console.log(`رمز عبور (نمایش فارسی): ۱۲۳۴۵۶`);
console.log(`رمز عبور (لاتین): ${TEST_PASSWORD}`);
console.log(`جلسات: ${sessionCount} | تکالیف: ${taskCount}`);
console.log(`دیتابیس: ${DB_PATH}`);