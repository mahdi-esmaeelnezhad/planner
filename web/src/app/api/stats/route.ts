import { tehranDay, weekDays } from "@/lib/time";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { handle } from "@/server/http";
import { totals } from "@/server/sessions";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    const today = tehranDay(Date.now());
    const week = weekDays(today);
    const profile = db()
      .prepare("SELECT first_name FROM users WHERE id = ?")
      .get(user.id) as { first_name: string | null } | undefined;
    const firstName = profile?.first_name?.trim() || null;
    return {
      today,
      todayTotal: totals(user.id, today, today),
      weekTotal: totals(user.id, week[0], week[6]),
      firstName,
    };
  });
}
