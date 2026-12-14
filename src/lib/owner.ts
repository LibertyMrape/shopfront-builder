import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getCurrentUser } from "./auth";
import type { Shop } from "./schema";

/**
 * Ownership. New shops belong to the signed-in owner's account. Shops made
 * before accounts existed (and demo shops) keep the per-shop owner-key cookie.
 */
export const ownerCookieName = (shopId: string) => `sfb_owner_${shopId.replace(/[^a-zA-Z0-9-]/g, "")}`;

export const ownerCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

export function keysMatch(a: string | undefined, b: string): boolean {
  if (!a) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function isOwner(shop: Pick<Shop, "id" | "ownerKey" | "ownerUserId">): Promise<boolean> {
  // Shops that belong to an account only open for that signed-in account.
  if (shop.ownerUserId) {
    const user = await getCurrentUser();
    return user?.id === shop.ownerUserId;
  }
  // Older and demo shops have no account: fall back to the owner-key cookie.
  const jar = await cookies();
  return keysMatch(jar.get(ownerCookieName(shop.id))?.value, shop.ownerKey);
}
