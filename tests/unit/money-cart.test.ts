import { describe, expect, it } from "vitest";
import { addToCart, cartCount, MAX_QTY, priceCart, setQty } from "@/lib/cart";
import {
  centsToInput,
  formatAmount,
  formatPrice,
  parseMoneyInput,
  roundSuggestedPrice,
  usdCentsToLocalCents,
  USD,
} from "@/lib/money";
import type { DeliveryOption, Product } from "@/lib/schema";

const ZIG = { code: "ZWG", symbol: "ZiG", ratePerUsd: 26.8 };
const UGX = { code: "UGX", symbol: "USh", ratePerUsd: 3700 };

describe("money", () => {
  it("formats USD and local currencies", () => {
    expect(formatAmount(1250, USD)).toBe("$12.50");
    expect(formatAmount(123456, USD)).toBe("$1,234.56");
    expect(formatAmount(1250, { code: "ZAR", symbol: "R", ratePerUsd: 18 })).toBe("R12.50");
    expect(formatAmount(4020, ZIG)).toBe("ZiG 40.20");
  });

  it("drops decimals for high-denomination currencies", () => {
    expect(formatPrice(150, "LOCAL", UGX)).toBe("USh 5,550");
  });

  it("converts USD cents to local cents", () => {
    expect(usdCentsToLocalCents(150, 26.8)).toBe(4020);
    expect(formatPrice(150, "LOCAL", ZIG)).toBe("ZiG 40.20");
    expect(formatPrice(150, "USD", ZIG)).toBe("$1.50");
  });

  it.each([
    [0.42, 40],
    [1.37, 135],
    [3.1, 300],
    [7.4, 750],
    [23.3, 2350],
    [0, 0],
    [-5, 0],
    [0.01, 5],
  ])("rounds suggested price %d → %d cents", (usd, cents) => {
    expect(roundSuggestedPrice(usd)).toBe(cents);
  });

  it("parses money input safely", () => {
    expect(parseMoneyInput("12")).toBe(1200);
    expect(parseMoneyInput("12.5")).toBe(1250);
    expect(parseMoneyInput("$1,012.05")).toBe(101205);
    expect(parseMoneyInput("0.1")).toBe(10);
    expect(parseMoneyInput("abc")).toBeNull();
    expect(parseMoneyInput("1.234")).toBeNull();
    expect(parseMoneyInput("-3")).toBeNull();
    expect(centsToInput(1205)).toBe("12.05");
  });
});

const products: Product[] = [
  { id: "eggs", name: "Eggs", description: "", priceCents: 350, categoryId: "c", emoji: "🥚", inStock: true },
  { id: "tomatoes", name: "Tomatoes", description: "", priceCents: 150, categoryId: "c", emoji: "🍅", inStock: true },
  { id: "milk", name: "Milk", description: "", priceCents: 120, categoryId: "c", emoji: "🥛", inStock: false },
];
const delivery: DeliveryOption = { id: "delivery", kind: "delivery", label: "Home", feeCents: 200, eta: "" };

describe("cart", () => {
  it("adds, increments and caps quantities", () => {
    let lines = addToCart([], "eggs");
    lines = addToCart(lines, "eggs", 2);
    lines = addToCart(lines, "tomatoes");
    expect(lines).toEqual([
      { productId: "eggs", qty: 3 },
      { productId: "tomatoes", qty: 1 },
    ]);
    expect(cartCount(lines)).toBe(4);
    expect(addToCart(lines, "eggs", 500)[0].qty).toBe(MAX_QTY);
  });

  it("sets and removes quantities", () => {
    const lines = [{ productId: "eggs", qty: 2 }];
    expect(setQty(lines, "eggs", 5)).toEqual([{ productId: "eggs", qty: 5 }]);
    expect(setQty(lines, "eggs", 0)).toEqual([]);
    expect(setQty(lines, "eggs", 1000)[0].qty).toBe(MAX_QTY);
  });

  it("prices a cart with delivery using integer cents", () => {
    const priced = priceCart(
      [
        { productId: "eggs", qty: 2 },
        { productId: "tomatoes", qty: 3 },
      ],
      products,
      delivery,
    );
    expect(priced.subtotalCents).toBe(2 * 350 + 3 * 150);
    expect(priced.deliveryCents).toBe(200);
    expect(priced.totalCents).toBe(1350);
    expect(priced.itemCount).toBe(5);
    expect(priced.items[0]).toMatchObject({ name: "Eggs", unitCents: 350, lineCents: 700 });
  });

  it("flags unknown and out-of-stock products, merges duplicate lines", () => {
    const priced = priceCart(
      [
        { productId: "eggs", qty: 1 },
        { productId: "eggs", qty: 1 },
        { productId: "milk", qty: 1 },
        { productId: "ghost", qty: 1 },
      ],
      products,
    );
    expect(priced.items).toHaveLength(1);
    expect(priced.items[0].qty).toBe(2);
    expect(priced.unavailable).toEqual(["milk", "ghost"]);
    expect(priced.deliveryCents).toBe(0);
  });

  it("charges no delivery on an empty cart", () => {
    expect(priceCart([], products, delivery).totalCents).toBe(0);
  });
});
