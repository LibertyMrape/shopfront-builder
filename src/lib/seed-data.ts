import { generateOfflineDraft } from "./generator/offline";
import { priceCart } from "./cart";
import { usdCentsToLocalCents } from "./money";
import type { Order, OrderStatus, Shop } from "./schema";
import { slugify } from "./slug";

/** Owner key for the seeded demo shops (documented in the README). */
export const DEMO_OWNER_KEY = "demo";

export const DEMO_SHOPS: { description: string; whatsapp: string; themeIndex?: number }[] = [
  {
    description:
      'My shop is called "Mai Rudo\'s Fresh Veg". I sell fresh vegetables and free-range eggs in Harare, delivery on weekends.',
    whatsapp: "+263 77 123 4567",
  },
  {
    description: 'Phone repair shop called "Screen Doctor" in Lusaka — screens, batteries, chargers and covers. Same-day delivery.',
    whatsapp: "+260 97 765 4321",
  },
  {
    description: 'Kitenge Corner — ankara dresses, chitenge fabric, shoes and bags plus tailoring in Nairobi. We deliver.',
    whatsapp: "+254 712 345 678",
  },
];

/** Build the demo shops + a handful of orders. Deterministic apart from timestamps. */
export function buildSeedData(now: Date = new Date()): { shops: Shop[]; orders: Order[] } {
  const shops: Shop[] = DEMO_SHOPS.map((demo, i) => {
    const draft = generateOfflineDraft(demo.description);
    draft.whatsapp = demo.whatsapp;
    if (i === 2) draft.name = "Kitenge Corner";
    const ts = new Date(now.getTime() - (10 - i) * 86_400_000).toISOString();
    return {
      ...draft,
      id: `demo-${i + 1}`,
      slug: slugify(draft.name),
      ownerKey: DEMO_OWNER_KEY,
      ownerUserId: null,
      status: "published",
      source: "offline",
      createdAt: ts,
      updatedAt: ts,
      publishedAt: ts,
    };
  });

  const customers = [
    { name: "Tariro M.", phone: "+263771000001" },
    { name: "Brian K.", phone: "+263772000002" },
    { name: "Nyasha C.", phone: "+263773000003" },
    { name: "Grace O.", phone: "+254712000004" },
  ];
  const statuses: OrderStatus[] = ["paid", "preparing", "completed", "completed"];
  const orders: Order[] = [];
  shops.forEach((shop, si) => {
    for (let k = 0; k < 4; k++) {
      const lines = [
        { productId: shop.products[(k * 2) % shop.products.length].id, qty: 1 + (k % 3) },
        { productId: shop.products[(k * 3 + 1) % shop.products.length].id, qty: 1 },
      ];
      const delivery = shop.delivery[k % shop.delivery.length];
      const priced = priceCart(lines, shop.products, delivery);
      const c = customers[(si + k) % customers.length];
      orders.push({
        id: `seed-${si + 1}-${k + 1}`,
        ref: `SF-DEM${si + 2}${"ABCD"[k]}${k + 2}`,
        shopId: shop.id,
        customerName: c.name,
        phone: c.phone,
        deliveryOptionId: delivery.id,
        deliveryLabel: delivery.label,
        address: delivery.kind === "delivery" ? "12 Example Road" : "",
        note: "",
        items: priced.items,
        subtotalCents: priced.subtotalCents,
        deliveryCents: priced.deliveryCents,
        totalCents: priced.totalCents,
        localTotal: {
          code: shop.currency.code,
          amount: usdCentsToLocalCents(priced.totalCents, shop.currency.ratePerUsd),
        },
        paymentMethod: "demo",
        status: statuses[k],
        createdAt: new Date(now.getTime() - (k * 7 + si) * 3_600_000).toISOString(),
      });
    }
  });
  return { shops, orders };
}
