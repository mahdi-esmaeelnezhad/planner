import { DAY_RE } from "@/lib/time";
import { db } from "./db";
import { fail } from "./http";

type Row = {
  id: string;
  user_id: number;
  title: string;
  subject: string | null;
  day: string;
  estimate_min: number | null;
  done_at: number | null;
};

export type Task = {
  id: string;
  title: string;
  subject: string | null;
  day: string;
  estimateMin: number | null;
  done: boolean;
};

function toDto(row: Row): Task {
  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    day: row.day,
    estimateMin: row.estimate_min,
    done: row.done_at !== null,
  };
}

function findOwned(userId: number, id: string): Row | undefined {
  const row = db().prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Row | undefined;
  if (row && row.user_id !== userId) fail("ID_CONFLICT", "این شناسه قبلاً استفاده شده", 409);
  return row;
}

function requireOwned(userId: number, id: string): Row {
  const row = findOwned(userId, id);
  if (!row) fail("NOT_FOUND", "تکلیف پیدا نشد", 404);
  return row;
}

function checkDay(day: unknown): string {
  if (typeof day !== "string" || !DAY_RE.test(day)) fail("VALIDATION", "تاریخ نامعتبر است");
  return day;
}

function checkEstimate(v: unknown): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 600) fail("VALIDATION", "تخمین باید بین ۱ تا ۶۰۰ دقیقه باشد");
  return n;
}

export function createTask(
  userId: number,
  input: { id: string; title: string; subject: string; day: unknown; estimateMin: unknown },
): Task {
  const day = checkDay(input.day);
  const estimate = checkEstimate(input.estimateMin);
  const d = db();
  return d.transaction(() => {
    const existing = findOwned(userId, input.id);
    if (existing) return toDto(existing);
    d.prepare(
      `INSERT INTO tasks (id, user_id, title, subject, day, estimate_min, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(input.id, userId, input.title, input.subject || null, day, estimate, Date.now());
    return toDto(requireOwned(userId, input.id));
  })();
}

export function updateTask(userId: number, id: string, patch: { done?: unknown; day?: unknown }): Task {
  const d = db();
  return d.transaction(() => {
    const row = requireOwned(userId, id);
    if (patch.day !== undefined) {
      const day = checkDay(patch.day);
      if (row.done_at !== null) fail("TASK_DONE", "تکلیف انجام‌شده جابه‌جا نمی‌شود", 409);
      d.prepare("UPDATE tasks SET day = ? WHERE id = ?").run(day, id);
    }
    if (patch.done !== undefined) {
      if (typeof patch.done !== "boolean") fail("VALIDATION", "وضعیت نامعتبر است");
      d.prepare("UPDATE tasks SET done_at = ? WHERE id = ?").run(patch.done ? (row.done_at ?? Date.now()) : null, id);
    }
    return toDto(requireOwned(userId, id));
  })();
}

export function deleteTask(userId: number, id: string): void {
  requireOwned(userId, id);
  db().prepare("DELETE FROM tasks WHERE id = ?").run(id);
}

export function listTasks(userId: number, fromDay: string, toDay: string): Task[] {
  const rows = db()
    .prepare("SELECT * FROM tasks WHERE user_id = ? AND day BETWEEN ? AND ? ORDER BY day, created_at")
    .all(userId, fromDay, toDay) as Row[];
  return rows.map(toDto);
}
