import { NextResponse } from "next/server";
import { allowAttempt, clientIp, hashPassword, startSession } from "@/lib/auth";
import { jsonError, readJson, zodDetails } from "@/lib/http";
import { signUpSchema } from "@/lib/schema";
import { store } from "@/lib/store";

/** POST /api/auth/signup — create an owner account and sign it in. */
export async function POST(req: Request) {
  if (!allowAttempt(`signup:${clientIp(req)}`, 10)) {
    return jsonError(429, "Too many attempts. Please wait a few minutes and try again.");
  }
  const parsed = signUpSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "Please check the highlighted fields.", zodDetails(parsed.error));

  const user = await store.createUser({
    email: parsed.data.email,
    name: parsed.data.name,
    passwordHash: await hashPassword(parsed.data.password),
  });
  if (!user) {
    return jsonError(409, "An account with this email already exists. Try signing in.", {
      email: "Already registered",
    });
  }

  const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
  await startSession(res, user.id);
  return res;
}
