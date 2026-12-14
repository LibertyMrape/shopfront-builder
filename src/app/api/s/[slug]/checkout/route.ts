import { NextResponse } from "next/server";
import { allowAttempt, clientIp } from "@/lib/auth";
import { prepareOrder } from "@/lib/checkout";
import { jsonError, readJson, zodDetails } from "@/lib/http";
import { generateOrderRef } from "@/lib/payment";
import { checkoutInputSchema } from "@/lib/schema";
import { store } from "@/lib/store";

type Ctx = { params: Promise<{ slug: string }> };

/** POST /api/s/:slug/checkout — public checkout; the order waits for the shop to confirm payment. */
export async function POST(req: Request, { params }: Ctx) {
  if (!allowAttempt(`checkout:${clientIp(req)}`, 30)) {
    return jsonError(429, "Too many orders from this connection. Please wait a few minutes.");
  }
  const { slug } = await params;
  const shop = await store.getShopBySlug(slug);
  if (!shop) return jsonError(404, "Shop not found");

  const parsed = checkoutInputSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    const details = zodDetails(parsed.error);
    return jsonError(400, Object.values(details)[0] ?? "Invalid checkout", details);
  }

  const outcome = prepareOrder(shop, parsed.data);
  if (!outcome.ok) return jsonError(outcome.status, outcome.error);

  const draft = outcome.order;
  while (await store.refExists(draft.ref)) draft.ref = generateOrderRef();
  const order = await store.createOrder(draft);
  return NextResponse.json({ ref: order.ref, totalCents: order.totalCents }, { status: 201 });
}
