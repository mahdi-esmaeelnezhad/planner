import { requireUser } from "@/server/auth";
import { clientId, handle, readJson, str } from "@/server/http";
import { dayRange } from "@/server/range";
import { createTask, listTasks } from "@/server/tasks";

export async function GET(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const { from, to } = dayRange(req);
    return { tasks: await listTasks(user.id, from, to) };
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson(req);
    const task = await createTask(user.id, {
      id: clientId(body.id),
      title: str(body.title, "عنوان", { max: 120 }),
      subject: str(body.subject, "درس", { max: 60, optional: true }),
      day: body.day,
      estimateMin: body.estimateMin,
    });
    return { task };
  });
}
