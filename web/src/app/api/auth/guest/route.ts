import { createGuest, currentUser, startSession } from "@/server/auth";
import { handle } from "@/server/http";

export async function POST() {
  return handle(async () => {
    const existing = await currentUser();
    if (existing) return { user: existing };
    const user = await createGuest();
    await startSession(user);
    return { user };
  });
}
