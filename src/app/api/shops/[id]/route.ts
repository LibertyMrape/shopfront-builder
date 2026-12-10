import { NextResponse } from "next/server";
import { jsonError, readJson, zodDetails } from "@/lib/http";
import { isOwner } from "@/lib/owner";
import { shopDraftSchema } from "@/lib/schema";
import { store, toPublicShop } from "@/lib/store";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/shops/:id — owner-only full shop (minus key). */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const shop = await store.getShop(id);
  if (!shop) return jsonError(404, "Shop not found");
  if (!(await isOwner(shop))) return jsonError(403, "Owner access required");
  return NextResponse.json(toPublicShop(shop));
}

/** PUT /api/shops/:id — save edits from the admin editor. */
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const shop = await store.getShop(id);
  if (!shop) return jsonError(404, "Shop not found");
  if (!(await isOwner(shop))) return jsonError(403, "Owner access required");

  const parsed = shopDraftSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "Please fix the highlighted fields", zodDetails(parsed.error));

  const updated = await store.updateShop(id, parsed.data);
  return NextResponse.json(toPublicShop(updated!));
}
