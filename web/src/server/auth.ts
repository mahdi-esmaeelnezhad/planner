import crypto from "node:crypto";
import { cookies } from "next/headers";
import { toLatinDigits } from "@/lib/time";
import { db } from "./db";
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

function userByPhone(phone: string): UserRow | undefined {
  return db()
    .prepare("SELECT id, phone, password_hash FROM users WHERE phone = ?")
    .get(phone) as UserRow | undefined;
}

function toUser(row: UserRow): User {
  return { id: row.id, phone: row.phone };
}

export function registerUser(input: {
  phone: string;
  firstName: string;
  lastName: string;
  password: string;
}): User {
  assertPassword(input.password);
  const passwordHash = hashPassword(input.password);
  const d = db();
  const existing = userByPhone(input.phone);
  if (existing?.password_hash) fail("PHONE_TAKEN", "این شماره قبلاً ثبت شده است");

  if (existing) {
    d.prepare(
      "UPDATE users SET first_name = ?, last_name = ?, password_hash = ? WHERE id = ?",
    ).run(input.firstName, input.lastName, passwordHash, existing.id);
    return { id: existing.id, phone: input.phone };
  }

  const info = d
    .prepare(
      `INSERT INTO users (phone, first_name, last_name, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(input.phone, input.firstName, input.lastName, passwordHash, Date.now());
  return { id: Number(info.lastInsertRowid), phone: input.phone };
}

export function loginWithPassword(phone: string, password: string): User {
  assertPassword(password);
  const row = userByPhone(phone);
  if (!row?.password_hash) fail("AUTH_FAILED", "شماره یا رمز عبور اشتباه است", 401);
  if (!verifyPassword(password, row.password_hash)) fail("AUTH_FAILED", "شماره یا رمز عبور اشتباه است", 401);
  return toUser(row);
}

export function createGuest(): User {
  const info = db().prepare("INSERT INTO users (phone, created_at) VALUES (NULL, ?)").run(Date.now());
  return { id: Number(info.lastInsertRowid), phone: null };
}

export async function startSession(user: User): Promise<void> {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = Date.now() + TOKEN_TTL_MS;
  db().prepare("INSERT INTO auth_tokens (token, user_id, expires_at) VALUES (?, ?, ?)").run(token, user.id, expires);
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
  if (token) db().prepare("DELETE FROM auth_tokens WHERE token = ?").run(token);
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = db()
    .prepare(
      `SELECT u.id, u.phone FROM auth_tokens t JOIN users u ON u.id = t.user_id
       WHERE t.token = ? AND t.expires_at > ?`,
    )
    .get(token, Date.now()) as User | undefined;
  return row ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) fail("UNAUTHENTICATED", "ابتدا وارد شو", 401);
  return user;
}