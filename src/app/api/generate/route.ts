import { NextResponse } from "next/server";
import { generateShopDraft } from "@/lib/generator";
import { jsonError, readJson, zodDetails } from "@/lib/http";
import { ownerCookieName, ownerCookieOptions } from "@/lib/owner";
import { generateInputSchema } from "@/lib/schema";
import { store } from "@/lib/store";

/** POST /api/generate — AI-generate a draft shop and make the caller its owner. */
export async function POST(req: Request) {
  const parsed = generateInputSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "Invalid input", zodDetails(parsed.error));

  const result = await generateShopDraft(parsed.data);
  const shop = await store.createShop(result.draft, result.source);

  const res = NextResponse.json(
    { id: shop.id, slug: shop.slug, source: result.source, warning: result.warning ?? null },
    { status: 201 },
  );
  res.cookies.set(ownerCookieName(shop.id), shop.ownerKey, ownerCookieOptions);
  return res;
}
