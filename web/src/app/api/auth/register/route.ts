import { normalizePhone, registerUser, startSession } from "@/server/auth";
import { handle, readJson, str } from "@/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req);
    const phone = normalizePhone(body.phone);
    const firstName = str(body.firstName, "نام");
    const lastName = str(body.lastName, "نام خانوادگی");
    const password = str(body.password, "رمز عبور", { max: 128 });
    const user = await registerUser({ phone, firstName, lastName, password });
    await startSession(user);
    return { user };
  });
}