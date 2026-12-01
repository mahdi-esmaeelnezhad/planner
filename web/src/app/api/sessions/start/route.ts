import { requireUser } from "@/server/auth";
import { clientId, handle, readJson, str } from "@/server/http";
import { startTimer } from "@/server/sessions";

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson(req);
    const session = await startTimer(user.id, clientId(body.id), str(body.subject, "درس", { max: 60 }));
    return { session, serverNow: Date.now() };
  });
}
