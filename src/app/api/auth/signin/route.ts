import { NextResponse } from "next/server";
import { allowAttempt, clientIp, getDummyHash, startSession, verifyPassword } from "@/lib/auth";
import { jsonError, readJson, zodDetails } from "@/lib/http";
import { signInSchema } from "@/lib/schema";
import { store } from "@/lib/store";

/** POST /api/auth/signin — sign in with email and password. */
export async function POST(req: Request) {
  const parsed = signInSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "Please check the highlighted fields.", zodDetails(parsed.error));

  const { email, password } = parsed.data;
  if (!allowAttempt(`signin:${clientIp(req)}`, 20) || !allowAttempt(`signin:${email}`, 10)) {
    return jsonError(429, "Too many attempts. Please wait a few minutes and try again.");
  }

  const user = await store.getUserByEmail(email);
  const ok = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) return jsonError(401, "That email and password don't match.");

  const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  await startSession(res, user.id);
  return res;
}
