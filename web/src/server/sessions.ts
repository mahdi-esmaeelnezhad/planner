import { DAY_RE, TIME_RE, tehranDay, tehranTimestamp } from "@/lib/time";
import { db } from "./db";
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

function pausesOf(sessionId: string): PauseRow[] {
  return db()
    .prepare("SELECT paused_at, resumed_at FROM session_pauses WHERE session_id = ? ORDER BY paused_at")
    .all(sessionId) as PauseRow[];
}

function closedPauseMs(pauses: PauseRow[]): number {
  return pauses.reduce((sum, p) => sum + (p.resumed_at === null ? 0 : p.resumed_at - p.paused_at), 0);
}

function toDto(row: Row): StudySession {
  const pauses = row.source === "timer" ? pausesOf(row.id) : [];
  const open = pauses.find((p) => p.resumed_at === null);
  return {
    id: row.id,
    subject: row.subject,
    source: row.source,
    status: row.status,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    netMs: row.net_ms,
    pauseMs: row.source === "timer" ? closedPauseMs(pauses) : row.manual_pause_ms,
    openPauseAt: open?.paused_at ?? null,
    day: row.day,
  };
}

function findOwned(userId: number, id: string): Row | undefined {
  const row = db().prepare("SELECT * FROM study_sessions WHERE id = ?").get(id) as Row | undefined;
  if (row && row.user_id !== userId) fail("ID_CONFLICT", "این شناسه قبلاً استفاده شده", 409);
  return row;
}

function requireOwned(userId: number, id: string): Row {
  const row = findOwned(userId, id);
  if (!row) fail("NOT_FOUND", "جلسه پیدا نشد", 404);
  return row;
}

function assertNoOverlap(userId: number, start: number, end: number, now: number, excludeId = ""): void {
  const hit = db()
    .prepare(
      `SELECT 1 FROM study_sessions
       WHERE user_id = ? AND id != ? AND started_at < ? AND COALESCE(ended_at, ?) > ?
       LIMIT 1`,
    )
    .get(userId, excludeId, end, now, start);
  if (hit) fail("OVERLAP", "این بازه با جلسه دیگری هم‌پوشانی دارد", 409);
}

export function activeSession(userId: number): StudySession | null {
  const row = db()
    .prepare("SELECT * FROM study_sessions WHERE user_id = ? AND status != 'finished'")
    .get(userId) as Row | undefined;
  return row ? toDto(row) : null;
}

export function startTimer(userId: number, id: string, subject: string): StudySession {
  const d = db();
  return d.transaction(() => {
    const existing = findOwned(userId, id);
    if (existing) return toDto(existing);

    const active = activeSession(userId);
    if (active) fail("ACTIVE_SESSION", "یک جلسه باز داری؛ اول آن را تمام کن", 409);

    const now = Date.now();
    assertNoOverlap(userId, now, now + 1, now);
    d.prepare(
      `INSERT INTO study_sessions (id, user_id, subject, source, status, started_at, day, created_at)
       VALUES (?, ?, ?, 'timer', 'running', ?, ?, ?)`,
    ).run(id, userId, subject, now, tehranDay(now), now);
    return toDto(requireOwned(userId, id));
  })();
}

export function pauseTimer(userId: number, id: string): StudySession {
  const d = db();
  return d.transaction(() => {
    const row = requireOwned(userId, id);
    if (row.status === "running") {
      d.prepare("INSERT INTO session_pauses (session_id, paused_at) VALUES (?, ?)").run(id, Date.now());
      d.prepare("UPDATE study_sessions SET status = 'paused' WHERE id = ?").run(id);
    } else if (row.status === "finished") {
      fail("FINISHED", "این جلسه تمام شده", 409);
    }
    return toDto(requireOwned(userId, id));
  })();
}

export function resumeTimer(userId: number, id: string): StudySession {
  const d = db();
  return d.transaction(() => {
    const row = requireOwned(userId, id);
    if (row.status === "paused") {
      d.prepare("UPDATE session_pauses SET resumed_at = ? WHERE session_id = ? AND resumed_at IS NULL").run(
        Date.now(),
        id,
      );
      d.prepare("UPDATE study_sessions SET status = 'running' WHERE id = ?").run(id);
    } else if (row.status === "finished") {
      fail("FINISHED", "این جلسه تمام شده", 409);
    }
    return toDto(requireOwned(userId, id));
  })();
}

export function finishTimer(userId: number, id: string): StudySession {
  const d = db();
  return d.transaction(() => {
    const row = requireOwned(userId, id);
    if (row.status === "finished") return toDto(row);

    const now = Date.now();
    d.prepare("UPDATE session_pauses SET resumed_at = ? WHERE session_id = ? AND resumed_at IS NULL").run(now, id);
    if (now <= row.started_at) {
      d.prepare("DELETE FROM study_sessions WHERE id = ?").run(id);
      fail("INVALID_RANGE", "پایان جلسه باید بعد از شروع باشد");
    }
    const net = Math.max(0, now - row.started_at - closedPauseMs(pausesOf(id)));
    d.prepare("UPDATE study_sessions SET status = 'finished', ended_at = ?, net_ms = ? WHERE id = ?").run(
      now,
      net,
      id,
    );
    return toDto(requireOwned(userId, id));
  })();
}

export type ManualInput = {
  id: string;
  subject: string;
  day: string;
  start: string;
  end: string;
  pauseMin: number;
};

export function addManual(userId: number, input: ManualInput): StudySession {
  if (!DAY_RE.test(input.day)) fail("VALIDATION", "تاریخ نامعتبر است");
  if (!TIME_RE.test(input.start) || !TIME_RE.test(input.end)) fail("VALIDATION", "ساعت نامعتبر است");
  if (!Number.isInteger(input.pauseMin) || input.pauseMin < 0) fail("VALIDATION", "مدت توقف نامعتبر است");

  const d = db();
  return d.transaction(() => {
    const existing = findOwned(userId, input.id);
    if (existing) return toDto(existing);

    const now = Date.now();
    const start = tehranTimestamp(input.day, input.start);
    const end = tehranTimestamp(input.day, input.end);
    const pauseMs = input.pauseMin * 60_000;

    if (end <= start) fail("INVALID_RANGE", "پایان جلسه باید بعد از شروع باشد");
    if (end > now) fail("FUTURE", "جلسه نمی‌تواند در آینده باشد");
    if (end - start > MAX_SESSION_MS) fail("TOO_LONG", "جلسه بیش از ۲۴ ساعت است");
    if (now - start > MANUAL_HISTORY_DAYS * MAX_SESSION_MS) fail("TOO_OLD", "فقط ۷ روز اخیر قابل ثبت است");
    if (pauseMs >= end - start) fail("VALIDATION", "توقف باید از طول جلسه کمتر باشد");
    assertNoOverlap(userId, start, end, now);

    d.prepare(
      `INSERT INTO study_sessions
         (id, user_id, subject, source, status, started_at, ended_at, manual_pause_ms, net_ms, day, created_at)
       VALUES (?, ?, ?, 'manual', 'finished', ?, ?, ?, ?, ?, ?)`,
    ).run(input.id, userId, input.subject, start, end, pauseMs, end - start - pauseMs, tehranDay(start), now);
    return toDto(requireOwned(userId, input.id));
  })();
}

export function deleteSession(userId: number, id: string): void {
  requireOwned(userId, id);
  db().prepare("DELETE FROM study_sessions WHERE id = ?").run(id);
}

export function listSessions(userId: number, fromDay: string, toDay: string): StudySession[] {
  const rows = db()
    .prepare(
      `SELECT * FROM study_sessions WHERE user_id = ? AND day BETWEEN ? AND ?
       ORDER BY started_at DESC`,
    )
    .all(userId, fromDay, toDay) as Row[];
  return rows.map(toDto);
}

export function totals(userId: number, fromDay: string, toDay: string): { netMs: number; manualMs: number } {
  const row = db()
    .prepare(
      `SELECT COALESCE(SUM(net_ms), 0) AS net,
              COALESCE(SUM(CASE WHEN source = 'manual' THEN net_ms ELSE 0 END), 0) AS manual
       FROM study_sessions
       WHERE user_id = ? AND status = 'finished' AND day BETWEEN ? AND ?`,
    )
    .get(userId, fromDay, toDay) as { net: number; manual: number };
  return { netMs: row.net, manualMs: row.manual };
}
