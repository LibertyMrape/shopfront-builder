import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/config";
import { keysMatch, ownerCookieName, ownerCookieOptions } from "@/lib/owner";
import { store } from "@/lib/store";

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET /api/shops/:id/claim?key=… — exchange an owner key (e.g. the "demo" key
 * of the seeded shops) for the owner cookie, then open the admin editor.
 * Only available in demo mode, and only for shops without an account.
 */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const url = new URL(req.url);
  const shop = await store.getShop(id);
  if (!isDemoMode() || !shop || shop.ownerUserId || !keysMatch(url.searchParams.get("key") ?? undefined, shop.ownerKey)) {
    return NextResponse.redirect(new URL("/?claim=failed", url), 303);
  }
  const next = url.searchParams.get("next") === "orders" ? `/admin/${id}/orders` : `/admin/${id}`;
  const res = NextResponse.redirect(new URL(next, url), 303);
  res.cookies.set(ownerCookieName(shop.id), shop.ownerKey, ownerCookieOptions);
  return res;
}
