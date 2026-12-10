import type { DeliveryOption, OrderLine, Product } from "./schema";

export type CartLine = { productId: string; qty: number };

export const MAX_QTY = 99;

export function addToCart(lines: CartLine[], productId: string, qty = 1): CartLine[] {
  const existing = lines.find((l) => l.productId === productId);
  if (existing) {
    return lines.map((l) =>
      l.productId === productId ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l,
    );
  }
  return [...lines, { productId, qty: Math.min(MAX_QTY, Math.max(1, qty)) }];
}

export function setQty(lines: CartLine[], productId: string, qty: number): CartLine[] {
  if (qty <= 0) return lines.filter((l) => l.productId !== productId);
  return lines.map((l) =>
    l.productId === productId ? { ...l, qty: Math.min(MAX_QTY, Math.floor(qty)) } : l,
  );
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((n, l) => n + l.qty, 0);
}

export type PricedCart = {
  items: OrderLine[];
  /** Product ids in the cart that no longer exist or are out of stock. */
  unavailable: string[];
  subtotalCents: number;
  deliveryCents: number;
  totalCents: number;
  itemCount: number;
};

/**
 * Price a cart against the catalogue. This is the single source of truth for
 * totals — the server re-runs it at checkout so client prices are never trusted.
 */
export function priceCart(
  lines: CartLine[],
  products: Product[],
  delivery?: DeliveryOption | null,
): PricedCart {
  const byId = new Map(products.map((p) => [p.id, p]));
  const items: OrderLine[] = [];
  const unavailable: string[] = [];
  const merged = new Map<string, number>();
  for (const l of lines) merged.set(l.productId, (merged.get(l.productId) ?? 0) + l.qty);

  for (const [productId, rawQty] of merged) {
    const p = byId.get(productId);
    if (!p || !p.inStock) {
      unavailable.push(productId);
      continue;
    }
    const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(rawQty)));
    items.push({
      productId,
      name: p.name,
      emoji: p.emoji,
      unitCents: p.priceCents,
      qty,
      lineCents: p.priceCents * qty,
    });
  }
  const subtotalCents = items.reduce((s, i) => s + i.lineCents, 0);
  const deliveryCents = items.length > 0 && delivery ? delivery.feeCents : 0;
  return {
    items,
    unavailable,
    subtotalCents,
    deliveryCents,
    totalCents: subtotalCents + deliveryCents,
    itemCount: items.reduce((n, i) => n + i.qty, 0),
  };
}
