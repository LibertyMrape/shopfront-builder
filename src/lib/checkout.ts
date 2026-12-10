import { priceCart } from "./cart";
import { usdCentsToLocalCents } from "./money";
import { generateOrderRef, simulateMobileMoneyPayment } from "./payment";
import type { CheckoutInput, Order, Shop } from "./schema";

export type CheckoutOutcome =
  | { ok: true; order: Omit<Order, "id" | "createdAt"> }
  | { ok: false; status: number; error: string };

/**
 * Validate a checkout against the live catalogue, charge the (simulated)
 * wallet and build the order record. Pure apart from the injected RNG, so it
 * is unit-tested directly; the API route only handles I/O.
 */
export function prepareOrder(
  shop: Shop,
  input: CheckoutInput,
  opts: { rand?: () => number; refTaken?: (ref: string) => boolean } = {},
): CheckoutOutcome {
  if (shop.status !== "published") return { ok: false, status: 409, error: "This shop is not accepting orders yet." };

  const delivery = shop.delivery.find((d) => d.id === input.deliveryOptionId);
  if (!delivery) return { ok: false, status: 400, error: "Please choose a delivery option." };
  if (delivery.kind === "delivery" && input.address.trim().length < 5) {
    return { ok: false, status: 400, error: "Please enter a delivery address." };
  }

  const priced = priceCart(input.items, shop.products, delivery);
  if (priced.unavailable.length > 0) {
    return { ok: false, status: 409, error: "Some items are no longer available. Please review your cart." };
  }
  if (priced.items.length === 0) return { ok: false, status: 400, error: "Your cart is empty." };

  const payment = simulateMobileMoneyPayment({
    phone: input.phone,
    pin: input.pin,
    amountCents: priced.totalCents,
    rand: opts.rand,
  });
  if (!payment.ok) return { ok: false, status: 402, error: payment.reason };

  let ref = generateOrderRef(opts.rand);
  for (let i = 0; opts.refTaken?.(ref) && i < 10; i++) ref = generateOrderRef(opts.rand);

  return {
    ok: true,
    order: {
      ref,
      shopId: shop.id,
      customerName: input.customerName,
      phone: input.phone,
      deliveryOptionId: delivery.id,
      deliveryLabel: delivery.label,
      address: delivery.kind === "delivery" ? input.address : "",
      note: input.note,
      items: priced.items,
      subtotalCents: priced.subtotalCents,
      deliveryCents: priced.deliveryCents,
      totalCents: priced.totalCents,
      localTotal: {
        code: shop.currency.code,
        amount: usdCentsToLocalCents(priced.totalCents, shop.currency.ratePerUsd),
      },
      transactionId: payment.transactionId,
      status: "paid",
    },
  };
}
