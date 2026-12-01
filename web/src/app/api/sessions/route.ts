import { requireUser } from "@/server/auth";
import { clientId, handle, readJson, str } from "@/server/http";
import { dayRange } from "@/server/range";
import { addManual, listSessions } from "@/server/sessions";

export async function GET(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const { from, to } = dayRange(req);
    return { sessions: await listSessions(user.id, from, to) };
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson(req);
    const session = await addManual(user.id, {
      id: clientId(body.id),
      subject: str(body.subject, "درس", { max: 60 }),
      day: str(body.day, "تاریخ", { max: 10 }),
      start: str(body.start, "ساعت شروع", { max: 5 }),
      end: str(body.end, "ساعت پایان", { max: 5 }),
      pauseMin: Number(body.pauseMin ?? 0),
    });
    return { session };
  });
}
