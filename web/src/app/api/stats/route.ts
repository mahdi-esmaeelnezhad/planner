import { tehranDay, weekDays } from "@/lib/time";
import { requireUser } from "@/server/auth";
import { sqlGet } from "@/server/db";
import { handle } from "@/server/http";
import { totals } from "@/server/sessions";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    const today = tehranDay(Date.now());
    const week = weekDays(today);
    const profile = await sqlGet<{ first_name: string | null }>("SELECT first_name FROM users WHERE id = ?", [user.id]);
    const firstName = profile?.first_name?.trim() || null;
    return {
      today,
      todayTotal: await totals(user.id, today, today),
      weekTotal: await totals(user.id, week[0], week[6]),
      firstName,
    };
  });
}
