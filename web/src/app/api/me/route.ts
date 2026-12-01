import { currentUser } from "@/server/auth";
import { handle } from "@/server/http";

export async function GET() {
  return handle(async () => ({ user: await currentUser() }));
}
