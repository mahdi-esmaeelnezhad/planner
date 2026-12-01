import { DAY_RE, addDays } from "@/lib/time";
import { fail } from "./http";

const MAX_RANGE_DAYS = 62;

export function dayRange(req: Request): { from: string; to: string } {
  const url = new URL(req.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  if (!DAY_RE.test(from) || !DAY_RE.test(to) || from > to) fail("VALIDATION", "بازه تاریخ نامعتبر است");
  if (addDays(from, MAX_RANGE_DAYS) < to) fail("VALIDATION", "بازه تاریخ بیش از حد بزرگ است");
  return { from, to };
}
