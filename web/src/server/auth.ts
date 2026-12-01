import crypto from "node:crypto";
import { cookies } from "next/headers";
import { toLatinDigits } from "@/lib/time";
import { sqlGet, sqlRun } from "./db";
import { fail } from "./http";

const COOKIE = "aster_token";
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PASSWORD_SALT_LEN = 16;
const PASSWORD_KEY_LEN = 64;

export type User = { id: number; phone: string | null };

export function normalizePhone(raw: unknown): string {
  const phone = toLatinDigits(String(raw ?? "")).replace(/[\s-]/g, "").replace(/^\+98/, "0");
  if (!/^09\d{9}$/.test(phone)) fail("INVALID_PHONE", "شماره موبایل معتبر نیست");
  return phone;
}

function assertPassword(raw: string): void {
  if (raw.length < 6) fail("WEAK_PASSWORD", "رمز عبور حداقل ۶ کاراکتر باشد");
  if (raw.length > 128) fail("VALIDATION", "رمز عبور بیش از حد طولانی است");
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(PASSWORD_SALT_LEN);
  const hash = crypto.scryptSync(password, salt, PASSWORD_KEY_LEN);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  if (expected.length !== PASSWORD_KEY_LEN) return false;
  const actual = crypto.scryptSync(password, salt, PASSWORD_KEY_LEN);
  return crypto.timingSafeEqual(expected, actual);
}

type UserRow = User & { password_hash: string | null };

async function userByPhone(phone: string): Promise<UserRow | undefined> {
  return sqlGet<UserRow>("SELECT id, phone, password_hash FROM users WHERE phone = ?", [phone]);
}

function toUser(row: UserRow): User {
  return { id: Number(row.id), phone: row.phone };
}

export async function registerUser(input: {
  phone: string;
  firstName: string;
  lastName: string;
  password: string;
}): Promise<User> {
  assertPassword(input.password);
  const passwordHash = hashPassword(input.password);
  const existing = await userByPhone(input.phone);
  if (existing?.password_hash) fail("PHONE_TAKEN", "این شماره قبلاً ثبت شده است");

  if (existing) {
    await sqlRun("UPDATE users SET first_name = ?, last_name = ?, password_hash = ? WHERE id = ?", [
      input.firstName,
      input.lastName,
      passwordHash,
      existing.id,
    ]);
    return { id: Number(existing.id), phone: input.phone };
  }

  const info = await sqlRun(
    `INSERT INTO users (phone, first_name, last_name, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    [input.phone, input.firstName, input.lastName, passwordHash, Date.now()],
  );
  return { id: info.lastInsertRowid, phone: input.phone };
}

export async function loginWithPassword(phone: string, password: string): Promise<User> {
  assertPassword(password);
  const row = await userByPhone(phone);
  if (!row?.password_hash) fail("AUTH_FAILED", "شماره یا رمز عبور اشتباه است", 401);
  if (!verifyPassword(password, row.password_hash)) fail("AUTH_FAILED", "شماره یا رمز عبور اشتباه است", 401);
  return toUser(row);
}

export async function createGuest(): Promise<User> {
  const info = await sqlRun("INSERT INTO users (phone, created_at) VALUES (NULL, ?)", [Date.now()]);
  return { id: info.lastInsertRowid, phone: null };
}

export async function startSession(user: User): Promise<void> {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = Date.now() + TOKEN_TTL_MS;
  await sqlRun("INSERT INTO auth_tokens (token, user_id, expires_at) VALUES (?, ?, ?)", [token, user.id, expires]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await sqlRun("DELETE FROM auth_tokens WHERE token = ?", [token]);
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = await sqlGet<User>(
    `SELECT u.id, u.phone FROM auth_tokens t JOIN users u ON u.id = t.user_id
       WHERE t.token = ? AND t.expires_at > ?`,
    [token, Date.now()],
  );
  return row ? { id: Number(row.id), phone: row.phone } : null;
}

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) fail("UNAUTHENTICATED", "ابتدا وارد شو", 401);
  return user;
}