import { describe, expect, it, vi } from "vitest";
import { aiShopSchema, aiShopToDraft, generateWithOpenAI, type AiShop } from "@/lib/generator/openai";
import { generateShopDraft } from "@/lib/generator";
import { shopDraftSchema } from "@/lib/schema";

const aiShop: AiShop = {
  name: "Lusaka Fresh",
  tagline: "Veg to your door",
  description: "Fresh veg from local farms.",
  businessType: "grocery",
  city: "Lusaka",
  country: "Zambia",
  theme: { name: "Leaf", primary: "#166534", accent: "#f59e0b", surface: "#f0fdf4" },
  categories: [
    {
      name: "Vegetables",
      products: [
        { name: "Tomatoes", description: "Ripe", priceUsd: 1.37, emoji: "🍅", unit: "per kg" },
        { name: "Tomatoes", description: "Duplicate name", priceUsd: 2, emoji: "🍅" },
      ],
    },
    { name: "Eggs", products: [{ name: "Eggs tray", description: "30 eggs", priceUsd: 3.5, emoji: "🥚" }] },
  ],
  hours: { weekday: { open: "08:00", close: "17:00" }, saturday: null, sunday: null },
  delivery: { pickup: true, delivery: true, deliveryFeeUsd: 2, eta: "Next day" },
};

function mockFetch(...contents: string[]) {
  const fn = vi.fn();
  for (const content of contents) {
    fn.mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 }));
  }
  return fn as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

describe("aiShopToDraft", () => {
  it("maps model output to a valid, id-based draft", () => {
    const draft = aiShopToDraft(aiShop, "");
    expect(shopDraftSchema.safeParse(draft).success).toBe(true);
    expect(draft.currency.code).toBe("ZMW");
    expect(draft.location.timezone).toBe("Africa/Lusaka");
    expect(draft.products.map((p) => p.id)).toEqual(["tomatoes", "tomatoes-2", "eggs-tray"]);
    expect(draft.products[0].priceCents).toBe(135); // rounded to nearest 5c
    expect(draft.hours.find((h) => h.day === "sun")?.closed).toBe(true);
    expect(draft.delivery.map((d) => d.kind)).toEqual(["pickup", "delivery"]);
  });
});

describe("generateWithOpenAI", () => {
  it("returns a draft for valid JSON output", async () => {
    const fetchImpl = mockFetch(JSON.stringify(aiShop));
    const draft = await generateWithOpenAI("veg in Lusaka", {}, { apiKey: "test", fetchImpl });
    expect(draft.name).toBe("Lusaka Fresh");
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect(JSON.parse(init.body).response_format).toEqual({ type: "json_object" });
  });

  it("retries once with validation errors fed back to the model", async () => {
    const fetchImpl = mockFetch(JSON.stringify({ ...aiShop, theme: { ...aiShop.theme, primary: "green" } }), JSON.stringify(aiShop));
    const draft = await generateWithOpenAI("veg", { shopName: "Override Name" }, { apiKey: "k", fetchImpl });
    expect(draft.name).toBe("Override Name");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const retryMessages = JSON.parse(fetchImpl.mock.calls[1][1].body).messages;
    expect(retryMessages.at(-1).content).toContain("theme.primary");
  });

  it("throws after two invalid responses", async () => {
    const fetchImpl = mockFetch("not json", "{}");
    await expect(generateWithOpenAI("veg", {}, { apiKey: "k", fetchImpl })).rejects.toThrow(/failed validation/);
  });

  it("schema rejects unknown business types", () => {
    expect(aiShopSchema.safeParse({ ...aiShop, businessType: "bank" }).success).toBe(false);
  });
});

describe("generateShopDraft fallback", () => {
  it("falls back to offline when OpenAI errors", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue(new Response("nope", { status: 500 })) as unknown as typeof fetch;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const result = await generateShopDraft(
        { mode: "describe", description: "fresh vegetables in Harare" },
        { OPENAI_API_KEY: "sk-test" },
      );
      expect(result.source).toBe("offline");
      expect(result.warning).toMatch(/HTTP 500/);
    } finally {
      globalThis.fetch = original;
      warn.mockRestore();
    }
  });
});
