import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readJson } from "@/lib/http";
import { isOwner } from "@/lib/owner";
import { orderStatusSchema } from "@/lib/schema";
import { store } from "@/lib/store";

type Ctx = { params: Promise<{ id: string; orderId: string }> };

/** PATCH /api/shops/:id/orders/:orderId { status } — owner updates fulfilment status. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, orderId } = await params;
  const shop = await store.getShop(id);
  if (!shop) return jsonError(404, "Shop not found");
  if (!(await isOwner(shop))) return jsonError(403, "Owner access required");

  const parsed = z.object({ status: orderStatusSchema }).safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "Invalid status");

  const order = await store.updateOrderStatus(id, orderId, parsed.data.status);
  if (!order) return jsonError(404, "Order not found");
  return NextResponse.json(order);
}
