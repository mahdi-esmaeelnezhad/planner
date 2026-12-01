import { DAY_RE, TIME_RE, tehranDay, tehranTimestamp } from "@/lib/time";
import { sqlAll, sqlGet, sqlRun, withTransaction } from "./db";
import { fail } from "./http";

const MAX_SESSION_MS = 24 * 60 * 60 * 1000;
const MANUAL_HISTORY_DAYS = 7;

type Row = {
  id: string;
  user_id: number;
  subject: string;
  source: "timer" | "manual";
  status: "running" | "paused" | "finished";
  started_at: number;
  ended_at: number | null;
  manual_pause_ms: number;
  net_ms: number | null;
  day: string;
};

type PauseRow = { paused_at: number; resumed_at: number | null };

export type StudySession = {
  id: string;
  subject: string;
  source: "timer" | "manual";
  status: Row["status"];
  startedAt: number;
  endedAt: number | null;
  netMs: number | null;
  pauseMs: number;
  openPauseAt: number | null;
  day: string;
};

async function pausesOf(sessionId: string): Promise<PauseRow[]> {
  return sqlAll<PauseRow>(
    "SELECT paused_at, resumed_at FROM session_pauses WHERE session_id = ? ORDER BY paused_at",
    [sessionId],
  );
}

function closedPauseMs(pauses: PauseRow[]): number {
  return pauses.reduce((sum, p) => sum + (p.resumed_at === null ? 0 : p.resumed_at - p.paused_at), 0);
}

async function toDto(row: Row): Promise<StudySession> {
  const pauses = row.source === "timer" ? await pausesOf(row.id) : [];
  const open = pauses.find((p) => p.resumed_at === null);
  return {
    id: row.id,
    subject: row.subject,
    source: row.source,
    status: row.status,
    startedAt: Number(row.started_at),
    endedAt: row.ended_at === null ? null : Number(row.ended_at),
    netMs: row.net_ms === null ? null : Number(row.net_ms),
    pauseMs: row.source === "timer" ? closedPauseMs(pauses) : Number(row.manual_pause_ms),
    openPauseAt: open?.paused_at ?? null,
    day: row.day,
  };
}

async function findOwned(userId: number, id: string): Promise<Row | undefined> {
  const row = await sqlGet<Row>("SELECT * FROM study_sessions WHERE id = ?", [id]);
  if (row && Number(row.user_id) !== userId) fail("ID_CONFLICT", "این شناسه قبلاً استفاده شده", 409);
  return row;
}

async function requireOwned(userId: number, id: string): Promise<Row> {
  const row = await findOwned(userId, id);
  if (!row) fail("NOT_FOUND", "جلسه پیدا نشد", 404);
  return row;
}

async function assertNoOverlap(userId: number, start: number, end: number, now: number, excludeId = ""): Promise<void> {
  const hit = await sqlGet(
    `SELECT 1 FROM study_sessions
       WHERE user_id = ? AND id != ? AND started_at < ? AND COALESCE(ended_at, ?) > ?
       LIMIT 1`,
    [userId, excludeId, end, now, start],
  );
  if (hit) fail("OVERLAP", "این بازه با جلسه دیگری هم‌پوشانی دارد", 409);
}

export async function activeSession(userId: number): Promise<StudySession | null> {
  const row = await sqlGet<Row>("SELECT * FROM study_sessions WHERE user_id = ? AND status != 'finished'", [userId]);
  return row ? await toDto(row) : null;
}

export async function startTimer(userId: number, id: string, subject: string): Promise<StudySession> {
  return withTransaction(async () => {
    const existing = await findOwned(userId, id);
    if (existing) return await toDto(existing);

    const active = await activeSession(userId);
    if (active) fail("ACTIVE_SESSION", "یک جلسه باز داری؛ اول آن را تمام کن", 409);

    const now = Date.now();
    await assertNoOverlap(userId, now, now + 1, now);
    await sqlRun(
      `INSERT INTO study_sessions (id, user_id, subject, source, status, started_at, day, created_at)
       VALUES (?, ?, ?, 'timer', 'running', ?, ?, ?)`,
      [id, userId, subject, now, tehranDay(now), now],
    );
    return await toDto(await requireOwned(userId, id));
  });
}

export async function pauseTimer(userId: number, id: string): Promise<StudySession> {
  return withTransaction(async () => {
    const row = await requireOwned(userId, id);
    if (row.status === "running") {
      await sqlRun("INSERT INTO session_pauses (session_id, paused_at) VALUES (?, ?)", [id, Date.now()]);
      await sqlRun("UPDATE study_sessions SET status = 'paused' WHERE id = ?", [id]);
    } else if (row.status === "finished") {
      fail("FINISHED", "این جلسه تمام شده", 409);
    }
    return await toDto(await requireOwned(userId, id));
  });
}

export async function resumeTimer(userId: number, id: string): Promise<StudySession> {
  return withTransaction(async () => {
    const row = await requireOwned(userId, id);
    if (row.status === "paused") {
      await sqlRun("UPDATE session_pauses SET resumed_at = ? WHERE session_id = ? AND resumed_at IS NULL", [
        Date.now(),
        id,
      ]);
      await sqlRun("UPDATE study_sessions SET status = 'running' WHERE id = ?", [id]);
    } else if (row.status === "finished") {
      fail("FINISHED", "این جلسه تمام شده", 409);
    }
    return await toDto(await requireOwned(userId, id));
  });
}

export async function finishTimer(userId: number, id: string): Promise<StudySession> {
  return withTransaction(async () => {
    const row = await requireOwned(userId, id);
    if (row.status === "finished") return await toDto(row);

    const now = Date.now();
    await sqlRun("UPDATE session_pauses SET resumed_at = ? WHERE session_id = ? AND resumed_at IS NULL", [now, id]);
    if (now <= Number(row.started_at)) {
      await sqlRun("DELETE FROM study_sessions WHERE id = ?", [id]);
      fail("INVALID_RANGE", "پایان جلسه باید بعد از شروع باشد");
    }
    const net = Math.max(0, now - Number(row.started_at) - closedPauseMs(await pausesOf(id)));
    await sqlRun("UPDATE study_sessions SET status = 'finished', ended_at = ?, net_ms = ? WHERE id = ?", [now, net, id]);
    return await toDto(await requireOwned(userId, id));
  });
}

export type ManualInput = {
  id: string;
  subject: string;
  day: string;
  start: string;
  end: string;
  pauseMin: number;
};

export async function addManual(userId: number, input: ManualInput): Promise<StudySession> {
  if (!DAY_RE.test(input.day)) fail("VALIDATION", "تاریخ نامعتبر است");
  if (!TIME_RE.test(input.start) || !TIME_RE.test(input.end)) fail("VALIDATION", "ساعت نامعتبر است");
  if (!Number.isInteger(input.pauseMin) || input.pauseMin < 0) fail("VALIDATION", "مدت توقف نامعتبر است");

  return withTransaction(async () => {
    const existing = await findOwned(userId, input.id);
    if (existing) return await toDto(existing);

    const now = Date.now();
    const start = tehranTimestamp(input.day, input.start);
    const end = tehranTimestamp(input.day, input.end);
    const pauseMs = input.pauseMin * 60_000;

    if (end <= start) fail("INVALID_RANGE", "پایان جلسه باید بعد از شروع باشد");
    if (end > now) fail("FUTURE", "جلسه نمی‌تواند در آینده باشد");
    if (end - start > MAX_SESSION_MS) fail("TOO_LONG", "جلسه بیش از ۲۴ ساعت است");
    if (now - start > MANUAL_HISTORY_DAYS * MAX_SESSION_MS) fail("TOO_OLD", "فقط ۷ روز اخیر قابل ثبت است");
    if (pauseMs >= end - start) fail("VALIDATION", "توقف باید از طول جلسه کمتر باشد");
    await assertNoOverlap(userId, start, end, now);

    await sqlRun(
      `INSERT INTO study_sessions
         (id, user_id, subject, source, status, started_at, ended_at, manual_pause_ms, net_ms, day, created_at)
       VALUES (?, ?, ?, 'manual', 'finished', ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        userId,
        input.subject,
        start,
        end,
        pauseMs,
        end - start - pauseMs,
        tehranDay(start),
        now,
      ],
    );
    return await toDto(await requireOwned(userId, input.id));
  });
}

export async function deleteSession(userId: number, id: string): Promise<void> {
  await requireOwned(userId, id);
  await sqlRun("DELETE FROM study_sessions WHERE id = ?", [id]);
}

export async function listSessions(userId: number, fromDay: string, toDay: string): Promise<StudySession[]> {
  const rows = await sqlAll<Row>(
    `SELECT * FROM study_sessions WHERE user_id = ? AND day BETWEEN ? AND ?
       ORDER BY started_at DESC`,
    [userId, fromDay, toDay],
  );
  return Promise.all(rows.map(toDto));
}

export async function totals(userId: number, fromDay: string, toDay: string): Promise<{ netMs: number; manualMs: number }> {
  const row = await sqlGet<{ net: number; manual: number }>(
    `SELECT COALESCE(SUM(net_ms), 0) AS net,
              COALESCE(SUM(CASE WHEN source = 'manual' THEN net_ms ELSE 0 END), 0) AS manual
       FROM study_sessions
       WHERE user_id = ? AND status = 'finished' AND day BETWEEN ? AND ?`,
    [userId, fromDay, toDay],
  );
  return { netMs: Number(row?.net ?? 0), manualMs: Number(row?.manual ?? 0) };
}