import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prepareOrder } from "@/lib/checkout";
import { generateOfflineDraft } from "@/lib/generator/offline";
import { checkoutInputSchema, generateInputSchema, shopDraftSchema, type Shop } from "@/lib/schema";
import { buildSeedData } from "@/lib/seed-data";
import { seq } from "./helpers";

const draft = generateOfflineDraft("I sell fresh vegetables and eggs in Harare, delivery on weekends");
const shop: Shop = {
  ...draft,
  id: "shop-1",
  slug: "veg",
  ownerKey: "secret",
  status: "published",
  source: "offline",
  createdAt: "",
  updatedAt: "",
  publishedAt: "",
};
const tomato = draft.products[0];

const validCheckout = {
  customerName: "Tariro",
  phone: "+263 77 123 4567",
  deliveryOptionId: "delivery",
  address: "12 Samora Machel Ave",
  items: [{ productId: tomato.id, qty: 2 }],
  pin: "1234",
};

describe("validation schemas", () => {
  it("rejects products pointing at unknown categories", () => {
    const bad = { ...draft, products: [{ ...tomato, categoryId: "nope" }] };
    const result = shopDraftSchema.safeParse(bad);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["products", 0, "categoryId"]);
  });

  it("rejects bad colours, hours and duplicate ids", () => {
    expect(shopDraftSchema.safeParse({ ...draft, theme: { ...draft.theme, primary: "red" } }).success).toBe(false);
    const hours = draft.hours.map((h, i) => (i === 0 ? { ...h, closed: false, open: "18:00", close: "08:00" } : h));
    expect(shopDraftSchema.safeParse({ ...draft, hours }).success).toBe(false);
    expect(shopDraftSchema.safeParse({ ...draft, products: [tomato, tomato] }).success).toBe(false);
    expect(shopDraftSchema.safeParse({ ...draft, whatsapp: "call me" }).success).toBe(false);
  });

  it("normalises phone numbers and requires a 4-digit PIN at checkout", () => {
    const parsed = checkoutInputSchema.parse(validCheckout);
    expect(parsed.phone).toBe("+263771234567");
    expect(parsed.note).toBe("");
    expect(checkoutInputSchema.safeParse({ ...validCheckout, pin: "12a4" }).success).toBe(false);
    expect(checkoutInputSchema.safeParse({ ...validCheckout, items: [] }).success).toBe(false);
    expect(checkoutInputSchema.safeParse({ ...validCheckout, totalCents: 1 }).success).toBe(false); // strict: no client totals
  });

  it("validates both generate modes", () => {
    expect(generateInputSchema.safeParse({ mode: "describe", description: "short" }).success).toBe(false);
    expect(generateInputSchema.safeParse({ mode: "wizard", businessType: "salon", delivery: "both" }).success).toBe(true);
    expect(generateInputSchema.safeParse({ mode: "wizard", businessType: "bank", delivery: "both" }).success).toBe(false);
  });
});

describe("prepareOrder", () => {
  const input = checkoutInputSchema.parse(validCheckout);

  it("prices from the catalogue, not the client, and creates a paid order", () => {
    const outcome = prepareOrder(shop, input, { rand: seq() });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const fee = shop.delivery.find((d) => d.id === "delivery")!.feeCents;
    expect(outcome.order.subtotalCents).toBe(tomato.priceCents * 2);
    expect(outcome.order.totalCents).toBe(tomato.priceCents * 2 + fee);
    expect(outcome.order.status).toBe("paid");
    expect(outcome.order.localTotal.code).toBe("ZWG");
    expect(outcome.order.ref).toMatch(/^SF-/);
  });

  it("declines PIN 0000 with HTTP 402", () => {
    expect(prepareOrder(shop, { ...input, pin: "0000" })).toMatchObject({ ok: false, status: 402 });
  });

  it("requires an address for delivery but not pickup", () => {
    expect(prepareOrder(shop, { ...input, address: "" })).toMatchObject({ ok: false, status: 400 });
    const pickup = prepareOrder(shop, { ...input, address: "", deliveryOptionId: "pickup" });
    expect(pickup.ok).toBe(true);
    if (pickup.ok) expect(pickup.order.deliveryCents).toBe(0);
  });

  it("refuses unpublished shops and unavailable items", () => {
    expect(prepareOrder({ ...shop, status: "draft" }, input)).toMatchObject({ ok: false, status: 409 });
    expect(prepareOrder(shop, { ...input, items: [{ productId: "ghost", qty: 1 }] })).toMatchObject({ ok: false, status: 409 });
  });
});

describe("JSON store", () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(path.join(tmpdir(), "sfb-store-"));
    process.env.DATA_DIR = dir;
  });
  afterAll(() => {
    delete process.env.DATA_DIR;
    rmSync(dir, { recursive: true, force: true });
  });

  it("seeds on first read, creates shops with unique slugs and stores orders", async () => {
    const { store } = await import("@/lib/store");
    const seeded = await store.listShops();
    expect(seeded).toHaveLength(3);

    const a = await store.createShop(draft, "offline");
    const b = await store.createShop(draft, "offline");
    expect(a.slug).not.toBe(b.slug);
    expect(a.status).toBe("draft");
    expect(a.ownerKey.length).toBeGreaterThan(16);
    expect(await store.listShops({ publishedOnly: true })).toHaveLength(3);

    await store.setPublished(a.id, true);
    expect((await store.getShopBySlug(a.slug))?.status).toBe("published");

    const outcome = prepareOrder((await store.getShop(a.id))!, checkoutInputSchema.parse(validCheckout));
    if (!outcome.ok) throw new Error(outcome.error);
    const order = await store.createOrder(outcome.order);
    expect(await store.getOrderByRef(order.ref)).toMatchObject({ shopId: a.id });
    expect(await store.updateOrderStatus(a.id, order.id, "completed")).toMatchObject({ status: "completed" });
    expect(await store.updateOrderStatus("other-shop", order.id, "cancelled")).toBeNull();
  });

  it("updates the slug on rename while draft, then locks it once published", async () => {
    const { store } = await import("@/lib/store");
    const shop = await store.createShop(draft, "offline");
    const renamed = await store.updateShop(shop.id, { ...draft, name: "Tendai's Garden" });
    expect(renamed?.slug).toBe("tendais-garden");
    await store.setPublished(shop.id, true);
    const again = await store.updateShop(shop.id, { ...draft, name: "Another Name" });
    expect(again?.slug).toBe("tendais-garden");
    expect(again?.name).toBe("Another Name");
  });

  it("serialises concurrent writes without losing data", async () => {
    const { store } = await import("@/lib/store");
    const before = (await store.listShops()).length;
    await Promise.all(Array.from({ length: 10 }, () => store.createShop(draft, "offline")));
    expect(await store.listShops()).toHaveLength(before + 10);
  });
});

describe("seed data", () => {
  it("builds 3 valid published demo shops with orders", () => {
    const { shops, orders } = buildSeedData(new Date("2026-12-10T10:00:00Z"));
    expect(shops.map((s) => s.businessType)).toEqual(["grocery", "phone-repair", "clothing"]);
    for (const s of shops) {
      expect(shopDraftSchema.safeParse(s).success).toBe(true);
      expect(s.status).toBe("published");
    }
    expect(new Set(shops.map((s) => s.slug)).size).toBe(3);
    expect(orders).toHaveLength(12);
    expect(orders.every((o) => o.totalCents === o.subtotalCents + o.deliveryCents)).toBe(true);
  });
});
