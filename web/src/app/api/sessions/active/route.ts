import { requireUser } from "@/server/auth";
import { handle } from "@/server/http";
import { activeSession } from "@/server/sessions";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return { session: activeSession(user.id), serverNow: Date.now() };
  });
}
