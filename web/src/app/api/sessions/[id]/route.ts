import type { NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { clientId, fail, handle, readJson } from "@/server/http";
import { deleteSession, finishTimer, pauseTimer, resumeTimer } from "@/server/sessions";

const ACTIONS = { pause: pauseTimer, resume: resumeTimer, finish: finishTimer };

export async function POST(req: NextRequest, ctx: RouteContext<"/api/sessions/[id]">) {
  return handle(async () => {
    const user = await requireUser();
    const id = clientId((await ctx.params).id);
    const { action } = await readJson(req);
    if (typeof action !== "string" || !(action in ACTIONS)) fail("VALIDATION", "عملیات نامعتبر است");
    const session = await ACTIONS[action as keyof typeof ACTIONS](user.id, id);
    return { session, serverNow: Date.now() };
  });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/sessions/[id]">) {
  return handle(async () => {
    const user = await requireUser();
    await deleteSession(user.id, clientId((await ctx.params).id));
    return { ok: true };
  });
}
