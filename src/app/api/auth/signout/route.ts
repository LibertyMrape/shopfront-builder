import { NextResponse } from "next/server";
import { endSession } from "@/lib/auth";

/** POST /api/auth/signout — end the current session. */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  await endSession(res);
  return res;
}
