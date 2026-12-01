import { DAY_RE } from "@/lib/time";
import { sqlAll, sqlGet, sqlRun, withTransaction } from "./db";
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

async function findOwned(userId: number, id: string): Promise<Row | undefined> {
  const row = await sqlGet<Row>("SELECT * FROM tasks WHERE id = ?", [id]);
  if (row && Number(row.user_id) !== userId) fail("ID_CONFLICT", "این شناسه قبلاً استفاده شده", 409);
  return row;
}

async function requireOwned(userId: number, id: string): Promise<Row> {
  const row = await findOwned(userId, id);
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

export async function createTask(
  userId: number,
  input: { id: string; title: string; subject: string; day: unknown; estimateMin: unknown },
): Promise<Task> {
  const day = checkDay(input.day);
  const estimate = checkEstimate(input.estimateMin);
  return withTransaction(async () => {
    const existing = await findOwned(userId, input.id);
    if (existing) return toDto(existing);
    await sqlRun(
      `INSERT INTO tasks (id, user_id, title, subject, day, estimate_min, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [input.id, userId, input.title, input.subject || null, day, estimate, Date.now()],
    );
    return toDto(await requireOwned(userId, input.id));
  });
}

export async function updateTask(userId: number, id: string, patch: { done?: unknown; day?: unknown }): Promise<Task> {
  return withTransaction(async () => {
    const row = await requireOwned(userId, id);
    if (patch.day !== undefined) {
      const day = checkDay(patch.day);
      if (row.done_at !== null) fail("TASK_DONE", "تکلیف انجام‌شده جابه‌جا نمی‌شود", 409);
      await sqlRun("UPDATE tasks SET day = ? WHERE id = ?", [day, id]);
    }
    if (patch.done !== undefined) {
      if (typeof patch.done !== "boolean") fail("VALIDATION", "وضعیت نامعتبر است");
      await sqlRun("UPDATE tasks SET done_at = ? WHERE id = ?", [patch.done ? (row.done_at ?? Date.now()) : null, id]);
    }
    return toDto(await requireOwned(userId, id));
  });
}

export async function deleteTask(userId: number, id: string): Promise<void> {
  await requireOwned(userId, id);
  await sqlRun("DELETE FROM tasks WHERE id = ?", [id]);
}

export async function listTasks(userId: number, fromDay: string, toDay: string): Promise<Task[]> {
  const rows = await sqlAll<Row>(
    "SELECT * FROM tasks WHERE user_id = ? AND day BETWEEN ? AND ? ORDER BY day, created_at",
    [userId, fromDay, toDay],
  );
  return rows.map(toDto);
}