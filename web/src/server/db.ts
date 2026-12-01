import { createClient, type Client, type Transaction } from "@libsql/client";
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import path from "node:path";

const SCHEMA_STATEMENTS = [
  "PRAGMA journal_mode = WAL",
  "PRAGMA foreign_keys = ON",
  `CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT UNIQUE,
  created_at INTEGER NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS otp_codes (
  phone TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
)`,
  `CREATE TABLE IF NOT EXISTS auth_tokens (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS study_sessions (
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
)`,
  `CREATE INDEX IF NOT EXISTS study_sessions_user_time
  ON study_sessions (user_id, started_at)`,
  `CREATE INDEX IF NOT EXISTS study_sessions_user_day
  ON study_sessions (user_id, day)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS study_sessions_one_active
  ON study_sessions (user_id) WHERE status != 'finished'`,
  `CREATE TABLE IF NOT EXISTS session_pauses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
  paused_at INTEGER NOT NULL,
  resumed_at INTEGER
)`,
  `CREATE INDEX IF NOT EXISTS session_pauses_session ON session_pauses (session_id)`,
  `CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT,
  day TEXT NOT NULL,
  estimate_min INTEGER,
  done_at INTEGER,
  created_at INTEGER NOT NULL
)`,
  `CREATE INDEX IF NOT EXISTS tasks_user_day ON tasks (user_id, day)`,
];

type SqlArg = string | number | bigint | null | boolean | Uint8Array;

const txStore = new AsyncLocalStorage<Client>();

let client: Client | undefined;
let schemaReady: Promise<void> | undefined;

function dbPath(): string {
  const file = process.env.ASTER_DB_PATH ?? path.join(process.cwd(), "data", "aster.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return file;
}

function getClient(): Client {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL ?? `file:${dbPath()}`;
    client = createClient({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  return client;
}

function execTarget(): Client {
  return txStore.getStore() ?? getClient();
}

async function migrateUsers(c: Client): Promise<void> {
  const info = await c.execute("PRAGMA table_info(users)");
  const names = new Set(info.rows.map((r) => String(r.name)));
  if (!names.has("first_name")) await c.execute("ALTER TABLE users ADD COLUMN first_name TEXT");
  if (!names.has("last_name")) await c.execute("ALTER TABLE users ADD COLUMN last_name TEXT");
  if (!names.has("password_hash")) await c.execute("ALTER TABLE users ADD COLUMN password_hash TEXT");
}

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const c = getClient();
      for (const sql of SCHEMA_STATEMENTS) await c.execute(sql);
      await migrateUsers(c);
    })();
  }
  await schemaReady;
}

function rowObj<T>(row: Record<string, unknown> | undefined): T | undefined {
  if (!row) return undefined;
  return row as T;
}

export async function sqlGet<T>(sql: string, args: SqlArg[] = []): Promise<T | undefined> {
  await ensureSchema();
  const r = await execTarget().execute({ sql, args });
  return rowObj<T>(r.rows[0] as Record<string, unknown> | undefined);
}

export async function sqlAll<T>(sql: string, args: SqlArg[] = []): Promise<T[]> {
  await ensureSchema();
  const r = await execTarget().execute({ sql, args });
  return r.rows as T[];
}

export async function sqlRun(sql: string, args: SqlArg[] = []): Promise<{ lastInsertRowid: number; changes: number }> {
  await ensureSchema();
  const r = await execTarget().execute({ sql, args });
  return { lastInsertRowid: Number(r.lastInsertRowid ?? 0), changes: r.rowsAffected };
}

export async function withTransaction<T>(fn: () => Promise<T>): Promise<T> {
  await ensureSchema();
  const root = getClient();
  const tx = await root.transaction("write");
  try {
    const result = await txStore.run(tx as unknown as Client, fn);
    await tx.commit();
    return result;
  } catch (e) {
    await tx.rollback();
    throw e;
  }
}

export type { Client, Transaction };