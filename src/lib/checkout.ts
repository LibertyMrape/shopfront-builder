import { priceCart } from "./cart";
import { usdCentsToLocalCents } from "./money";
import { generateOrderRef } from "./payment";
import { DEFAULT_PAYMENTS, type CheckoutInput, type Order, type Shop } from "./schema";

export type CheckoutOutcome =
  | { ok: true; order: Omit<Order, "id" | "createdAt"> }
  | { ok: false; status: number; error: string };

/**
 * Validate a checkout against the live catalogue and the shop's payment
 * settings, then build the order record. Orders start as "pending": the
 * owner confirms payment (cash on delivery or an EcoCash transfer) before
 * preparing them. Pure apart from the injected RNG, so it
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

  const payments = shop.payments ?? DEFAULT_PAYMENTS;
  const paymentRef = input.paymentRef.trim();
  if (input.paymentMethod === "cash" && !payments.cash) {
    return { ok: false, status: 400, error: "This shop doesn't take cash payments. Please choose another option." };
  }
  if (input.paymentMethod === "ecocash") {
    if (!payments.ecocash.enabled) {
      return { ok: false, status: 400, error: "This shop doesn't take EcoCash. Please choose another option." };
    }
    if (paymentRef.length < 4) {
      return { ok: false, status: 400, error: "Please enter the EcoCash confirmation code from your SMS." };
    }
  }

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
      paymentMethod: input.paymentMethod,
      ...(input.paymentMethod === "ecocash" ? { paymentRef } : {}),
      status: "pending",
    },
  };
}
