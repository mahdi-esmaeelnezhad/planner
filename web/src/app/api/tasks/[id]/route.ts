import type { NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { clientId, handle, readJson } from "@/server/http";
import { deleteTask, updateTask } from "@/server/tasks";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/tasks/[id]">) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson(req);
    const task = await updateTask(user.id, clientId((await ctx.params).id), { done: body.done, day: body.day });
    return { task };
  });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/tasks/[id]">) {
  return handle(async () => {
    const user = await requireUser();
    await deleteTask(user.id, clientId((await ctx.params).id));
    return { ok: true };
  });
}
