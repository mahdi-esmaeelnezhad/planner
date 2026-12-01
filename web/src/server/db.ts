import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT UNIQUE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  phone TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('timer', 'manual')),
  status TEXT NOT NULL CHECK (status IN ('running', 'paused', 'finished')),
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  manual_pause_ms INTEGER NOT NULL DEFAULT 0,
  net_ms INTEGER,
  day TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS study_sessions_user_time
  ON study_sessions (user_id, started_at);
CREATE INDEX IF NOT EXISTS study_sessions_user_day
  ON study_sessions (user_id, day);
CREATE UNIQUE INDEX IF NOT EXISTS study_sessions_one_active
  ON study_sessions (user_id) WHERE status != 'finished';

CREATE TABLE IF NOT EXISTS session_pauses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
  paused_at INTEGER NOT NULL,
  resumed_at INTEGER
);

CREATE INDEX IF NOT EXISTS session_pauses_session ON session_pauses (session_id);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT,
  day TEXT NOT NULL,
  estimate_min INTEGER,
  done_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS tasks_user_day ON tasks (user_id, day);
`;

const globalForDb = globalThis as unknown as { asterDb?: Database.Database };

function migrateUsers(db: Database.Database): void {
  const cols = db.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  const names = new Set(cols.map((c) => c.name));
  if (!names.has("first_name")) db.exec("ALTER TABLE users ADD COLUMN first_name TEXT");
  if (!names.has("last_name")) db.exec("ALTER TABLE users ADD COLUMN last_name TEXT");
  if (!names.has("password_hash")) db.exec("ALTER TABLE users ADD COLUMN password_hash TEXT");
}

function open(): Database.Database {
  const file = process.env.ASTER_DB_PATH ?? path.join(process.cwd(), "data", "aster.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.exec(SCHEMA);
  migrateUsers(db);
  return db;
}

export function db(): Database.Database {
  globalForDb.asterDb ??= open();
  return globalForDb.asterDb;
}
