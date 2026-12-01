import { unstable_rethrow } from "next/navigation";

export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 422,
  ) {
    super(message);
  }
}

export function fail(code: string, message: string, status = 422): never {
  throw new DomainError(code, message, status);
}

export async function handle(fn: () => Promise<unknown> | unknown): Promise<Response> {
  try {
    const body = await fn();
    return body instanceof Response ? body : Response.json(body ?? { ok: true });
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof DomainError) {
      return Response.json({ error: e.code, message: e.message }, { status: e.status });
    }
    console.error(e);
    return Response.json({ error: "INTERNAL", message: "خطای سرور" }, { status: 500 });
  }
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {}
  fail("BAD_JSON", "درخواست نامعتبر است", 400);
}

export function str(v: unknown, field: string, { max = 120, optional = false } = {}): string {
  if (v === undefined || v === null || v === "") {
    if (optional) return "";
    fail("VALIDATION", `${field} لازم است`);
  }
  if (typeof v !== "string") fail("VALIDATION", `${field} نامعتبر است`);
  const s = v.trim();
  if (!s && !optional) fail("VALIDATION", `${field} لازم است`);
  if (s.length > max) fail("VALIDATION", `${field} بیش از حد طولانی است`);
  return s;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function clientId(v: unknown): string {
  if (typeof v !== "string" || !UUID_RE.test(v)) fail("VALIDATION", "شناسه نامعتبر است");
  return v.toLowerCase();
}
