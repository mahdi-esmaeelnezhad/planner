// Phase 1 acceptance checks (docs/acceptance-criteria.md — "زمان و برنامه").
// Usage: ASTER_DB_PATH=/tmp/aster-test.db npx next start -p 3999 & BASE=http://localhost:3999 node scripts/acceptance-phase1.mjs
import assert from "node:assert/strict";
import crypto from "node:crypto";
import Database from "better-sqlite3";

const BASE = process.env.BASE ?? "http://localhost:3999";
const DB_PATH = process.env.ASTER_DB_PATH ?? "/tmp/aster-test.db";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const id = () => crypto.randomUUID();

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" });
const today = dayFmt.format(new Date());
const shift = (day, n) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const yesterday = shift(today, -1);
const twoDaysAgo = shift(today, -2);
const tomorrow = shift(today, 1);

function client() {
  let cookie = "";
  return async function call(method, path, body) {
    const res = await fetch(BASE + path, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return { status: res.status, body: await res.json() };
  };
}

const sessionCount = (sid) =>
  new Database(DB_PATH, { readonly: true }).prepare("SELECT COUNT(*) c FROM study_sessions WHERE id = ?").get(sid).c;

let passed = 0;
async function check(name, fn) {
  await fn();
  passed++;
  console.log(`✓ ${name}`);
}

const a = client();
const b = client();
await a("POST", "/api/auth/guest");
await b("POST", "/api/auth/guest");

const timerId = id();

await check("starting a timer twice with the same id returns the same row", async () => {
  const r1 = await a("POST", "/api/sessions/start", { id: timerId, subject: "ریاضی" });
  const r2 = await a("POST", "/api/sessions/start", { id: timerId, subject: "ریاضی" });
  assert.equal(r1.status, 200);
  assert.equal(r2.body.session.startedAt, r1.body.session.startedAt);
  assert.equal(sessionCount(timerId), 1);
});

await check("a second concurrent timer is rejected", async () => {
  const r = await a("POST", "/api/sessions/start", { id: id(), subject: "فیزیک" });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "ACTIVE_SESSION");
});

await check("another user cannot reuse a session id", async () => {
  const r = await b("POST", "/api/sessions/start", { id: timerId, subject: "شیمی" });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "ID_CONFLICT");
});

await check("reopening the app resumes the same open session", async () => {
  const r = await a("GET", "/api/sessions/active");
  assert.equal(r.body.session.id, timerId);
});

await check("net duration = interval minus pauses, computed by the server", async () => {
  await sleep(600);
  await a("POST", `/api/sessions/${timerId}`, { action: "pause" });
  await sleep(1200);
  await a("POST", `/api/sessions/${timerId}`, { action: "resume" });
  await sleep(600);
  const r = await a("POST", `/api/sessions/${timerId}`, { action: "finish" });
  const s = r.body.session;
  assert.equal(s.status, "finished");
  assert.ok(s.pauseMs >= 1200, `pauseMs ${s.pauseMs}`);
  assert.equal(s.netMs, s.endedAt - s.startedAt - s.pauseMs);
  const again = await a("POST", `/api/sessions/${timerId}`, { action: "finish" });
  assert.equal(again.body.session.netMs, s.netMs, "finishing twice must not change duration");
});

await check("end before or equal to start is rejected", async () => {
  const r1 = await a("POST", "/api/sessions", { id: id(), subject: "زیست", day: yesterday, start: "10:00", end: "09:00", pauseMin: 0 });
  const r2 = await a("POST", "/api/sessions", { id: id(), subject: "زیست", day: yesterday, start: "10:00", end: "10:00", pauseMin: 0 });
  assert.equal(r1.body.error, "INVALID_RANGE");
  assert.equal(r2.body.error, "INVALID_RANGE");
});

await check("a session in the future is rejected", async () => {
  const r = await a("POST", "/api/sessions", { id: id(), subject: "زیست", day: tomorrow, start: "10:00", end: "11:00", pauseMin: 0 });
  assert.equal(r.body.error, "FUTURE");
});

const manualId = id();
await check("overlapping sessions of one user are rejected; resending the same id adds nothing", async () => {
  const body = { id: manualId, subject: "ادبیات", day: yesterday, start: "10:00", end: "11:00", pauseMin: 10 };
  const ok = await a("POST", "/api/sessions", body);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.session.netMs, 50 * 60_000);
  const overlap = await a("POST", "/api/sessions", { ...body, id: id(), start: "10:30", end: "11:30" });
  assert.equal(overlap.status, 409);
  assert.equal(overlap.body.error, "OVERLAP");
  const resend = await a("POST", "/api/sessions", body);
  assert.equal(resend.body.session.id, manualId);
  assert.equal(sessionCount(manualId), 1);
});

await check("manual session over 2h is kept in history", async () => {
  const r = await a("POST", "/api/sessions", { id: id(), subject: "عربی", day: yesterday, start: "13:00", end: "16:30", pauseMin: 0 });
  assert.equal(r.status, 200);
  assert.equal(r.body.session.netMs, 3.5 * 3_600_000);
});

await check("personal totals have no 8-hour cap", async () => {
  await a("POST", "/api/sessions", { id: id(), subject: "دینی", day: twoDaysAgo, start: "00:00", end: "09:30", pauseMin: 0 });
  const list = await a("GET", `/api/sessions?from=${twoDaysAgo}&to=${twoDaysAgo}`);
  const sum = list.body.sessions.reduce((t, s) => t + (s.netMs ?? 0), 0);
  assert.equal(sum, 9.5 * 3_600_000);
});

await check("completing a task adds zero minutes", async () => {
  const before = (await a("GET", "/api/stats")).body;
  const taskId = id();
  await a("POST", "/api/tasks", { id: taskId, title: "فصل ۳", subject: "ریاضی", day: today, estimateMin: 90 });
  await a("PATCH", `/api/tasks/${taskId}`, { done: true });
  const after = (await a("GET", "/api/stats")).body;
  assert.equal(after.todayTotal.netMs, before.todayTotal.netMs);
});

await check("moving an unfinished task keeps its id and only changes the date", async () => {
  const taskId = id();
  await a("POST", "/api/tasks", { id: taskId, title: "تمرین", day: today });
  await a("POST", "/api/tasks", { id: taskId, title: "تمرین", day: today });
  const moved = await a("PATCH", `/api/tasks/${taskId}`, { day: tomorrow });
  assert.equal(moved.body.task.id, taskId);
  assert.equal(moved.body.task.day, tomorrow);
  const tomorrowTasks = (await a("GET", `/api/tasks?from=${tomorrow}&to=${tomorrow}`)).body.tasks;
  const todayTasks = (await a("GET", `/api/tasks?from=${today}&to=${today}`)).body.tasks;
  assert.equal(tomorrowTasks.filter((t) => t.id === taskId).length, 1);
  assert.equal(todayTasks.filter((t) => t.id === taskId).length, 0);
});

await check("OTP login: wrong code rejected, right code (Persian digits) accepted", async () => {
  const c = client();
  await c("POST", "/api/auth/request", { phone: "۰۹۱۲۰۰۰۰۰۰۱" });
  const code = new Database(DB_PATH, { readonly: true }).prepare("SELECT code FROM otp_codes WHERE phone = ?").get("09120000001").code;
  const wrong = await c("POST", "/api/auth/verify", { phone: "09120000001", code: "00000" });
  assert.equal(wrong.body.error, "OTP_WRONG");
  const ok = await c("POST", "/api/auth/verify", { phone: "09120000001", code });
  assert.equal(ok.body.user.phone, "09120000001");
  assert.ok((await c("GET", "/api/me")).body.user);
});

await check("unauthenticated requests are rejected", async () => {
  const r = await client()("GET", "/api/stats");
  assert.equal(r.status, 401);
});

console.log(`\n${passed} checks passed`);
