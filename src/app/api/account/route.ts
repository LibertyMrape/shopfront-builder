import { NextResponse } from "next/server";
import { z } from "zod";
import { endSession, getCurrentUser } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { store } from "@/lib/store";

const deleteSchema = z.object({ confirm: z.literal("DELETE") }).strict();

/**
 * DELETE /api/account — permanently delete the signed-in account, its shops
 * and their orders. Required by Apple (guideline 5.1.1(v)) and Google Play.
 */
export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in first.");
  if (!deleteSchema.safeParse(await readJson(req)).success) {
    return jsonError(400, 'Type DELETE to confirm.', { confirm: "Type DELETE to confirm" });
  }

  const result = await store.deleteUser(user.id);
  const res = NextResponse.json({ ok: true, shopsDeleted: result.shops });
  await endSession(res);
  return res;
}
