import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readJson } from "@/lib/http";
import { isOwner } from "@/lib/owner";
import { store, toPublicShop } from "@/lib/store";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/shops/:id/publish { published: boolean } */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const shop = await store.getShop(id);
  if (!shop) return jsonError(404, "Shop not found");
  if (!(await isOwner(shop))) return jsonError(403, "Owner access required");

  const parsed = z.object({ published: z.boolean() }).safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "Expected { published: boolean }");

  const updated = await store.setPublished(id, parsed.data.published);
  return NextResponse.json(toPublicShop(updated!));
}
