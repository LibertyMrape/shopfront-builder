import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generateShopDraft } from "@/lib/generator";
import { jsonError, readJson, zodDetails } from "@/lib/http";
import { generateInputSchema } from "@/lib/schema";
import { store } from "@/lib/store";

/** POST /api/generate — generate a draft shop owned by the signed-in account. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in to create a shop.");

  const parsed = generateInputSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "Invalid input", zodDetails(parsed.error));

  const result = await generateShopDraft(parsed.data);
  const shop = await store.createShop(result.draft, result.source, user.id);

  return NextResponse.json(
    { id: shop.id, slug: shop.slug, source: result.source, warning: result.warning ?? null },
    { status: 201 },
  );
}
