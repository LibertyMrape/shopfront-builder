import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Shop } from "./schema";

/**
 * Lightweight ownership: when a shop is created the server sets an httpOnly
 * cookie holding a random owner key. Admin pages and APIs require it.
 * (Real accounts would come from the host super app's identity — see roadmap.)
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

export async function isOwner(shop: Pick<Shop, "id" | "ownerKey">): Promise<boolean> {
  const jar = await cookies();
  return keysMatch(jar.get(ownerCookieName(shop.id))?.value, shop.ownerKey);
}
