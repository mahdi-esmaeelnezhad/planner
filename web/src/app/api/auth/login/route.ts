import { loginWithPassword, normalizePhone, startSession } from "@/server/auth";
import { handle, readJson, str } from "@/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req);
    const phone = normalizePhone(body.phone);
    const password = str(body.password, "رمز عبور", { max: 128 });
    const user = await loginWithPassword(phone, password);
    await startSession(user);
    return { user };
  });
}