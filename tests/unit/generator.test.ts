import { describe, expect, it } from "vitest";
import {
  detectBusinessType,
  extractShopName,
  extractWhatsapp,
  generateOfflineDraft,
  hashString,
  seededRandom,
} from "@/lib/generator/offline";
import { generateShopDraft, wizardToPrompt } from "@/lib/generator";
import { detectRegion } from "@/lib/generator/regions";
import { TEMPLATE_LIST } from "@/lib/generator/templates";
import { BUSINESS_TYPES, shopDraftSchema } from "@/lib/schema";

describe("detectBusinessType", () => {
  it.each([
    ["I sell fresh vegetables and eggs in Harare", "grocery"],
    ["Braids, nails and barber services", "salon"],
    ["Cement, tools, plumbing pipes and solar panels", "hardware"],
    ["Home-cooked sadza meals and chicken and chips for lunch", "food"],
    ["Ankara dresses, sneakers and tailoring", "clothing"],
    ["We fix cracked phone screens and sell chargers", "phone-repair"],
  ])("classifies %j as %s", (text, expected) => {
    expect(detectBusinessType(text).type).toBe(expected);
  });

  it("falls back to grocery with zero confidence for unknown text", () => {
    expect(detectBusinessType("hello world")).toEqual({ type: "grocery", confidence: 0 });
  });
});

describe("text extraction helpers", () => {
  it("extracts quoted or 'called' shop names", () => {
    expect(extractShopName('My shop is called "Mai Rudo\'s Veg". We sell…')).toBe("Mai Rudo's Veg");
    expect(extractShopName("A salon called Glow Studio in Harare")).toBe("Glow Studio");
    expect(extractShopName("just vegetables")).toBeNull();
  });

  it("extracts international WhatsApp numbers", () => {
    expect(extractWhatsapp("WhatsApp me on +263 77 123 4567 anytime")).toBe("+263 77 123 4567");
    expect(extractWhatsapp("no number here")).toBe("");
  });

  it("detects region, currency and timezone from the city", () => {
    const { region, location } = detectRegion("delivery around Nairobi CBD");
    expect(region.currency.code).toBe("KES");
    expect(location).toEqual({ city: "Nairobi", country: "Kenya", timezone: "Africa/Nairobi" });
    expect(detectRegion("somewhere unknown").location.city).toBe("Harare");
  });
});

describe("seeded randomness", () => {
  it("is deterministic for the same seed", () => {
    const a = seededRandom(hashString("abc"));
    const b = seededRandom(hashString("abc"));
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    const r = seededRandom(1)();
    expect(r).toBeGreaterThanOrEqual(0);
    expect(r).toBeLessThan(1);
  });
});

describe("generateOfflineDraft", () => {
  const description = "I sell fresh vegetables and eggs in Harare, delivery on weekends";

  it("builds a schema-valid shop from the hero example", () => {
    const draft = generateOfflineDraft(description);
    expect(shopDraftSchema.safeParse(draft).success).toBe(true);
    expect(draft.businessType).toBe("grocery");
    expect(draft.location.city).toBe("Harare");
    expect(draft.currency.code).toBe("ZWG");
    // only the categories the owner mentioned (vegetables + eggs)
    expect(draft.categories.map((c) => c.id)).toEqual(["vegetables", "eggs-dairy"]);
    const delivery = draft.delivery.find((d) => d.kind === "delivery");
    expect(delivery?.eta).toMatch(/weekend/i);
    expect(draft.delivery.some((d) => d.kind === "pickup")).toBe(true);
  });

  it("is deterministic — same input, same shop", () => {
    expect(generateOfflineDraft(description)).toEqual(generateOfflineDraft(description));
  });

  it("varies output for different descriptions", () => {
    const a = generateOfflineDraft("grocery shop in Mutare selling fruit");
    const b = generateOfflineDraft("hardware shop in Mutare selling cement");
    expect(a.name).not.toBe(b.name);
    expect(a.businessType).not.toBe(b.businessType);
  });

  it.each(BUSINESS_TYPES)("produces a valid shop for every template: %s", (type) => {
    const draft = generateOfflineDraft("A small business", { businessType: type });
    expect(shopDraftSchema.safeParse(draft).success).toBe(true);
    expect(draft.products.length).toBeGreaterThanOrEqual(5);
    expect(draft.products.every((p) => p.priceCents > 0)).toBe(true);
    expect(new Set(draft.products.map((p) => p.id)).size).toBe(draft.products.length);
  });

  it("honours hints for name, city and pickup-only fulfilment", () => {
    const draft = generateOfflineDraft("phone repairs", {
      businessType: "phone-repair",
      shopName: "Tino's Fix",
      city: "Chinhoyi",
      delivery: "pickup",
    });
    expect(draft.name).toBe("Tino's Fix");
    expect(draft.location.city).toBe("Chinhoyi");
    expect(draft.delivery.map((d) => d.kind)).toEqual(["pickup"]);
  });

  it("applies free delivery when mentioned", () => {
    const draft = generateOfflineDraft("Fresh vegetables in Harare with free delivery");
    expect(draft.delivery.find((d) => d.kind === "delivery")?.feeCents).toBe(0);
  });

  it("all templates have unique category ids and themes with valid colours", () => {
    for (const t of TEMPLATE_LIST) {
      const ids = t.categories.map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const theme of t.themes) expect(theme.primary).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe("generateShopDraft (provider selection)", () => {
  it("uses the offline generator when no API key is set", async () => {
    const result = await generateShopDraft({ mode: "describe", description: "Braids and nails in Bulawayo" }, {});
    expect(result.source).toBe("offline");
    expect(result.draft.businessType).toBe("salon");
    expect(result.draft.location.city).toBe("Bulawayo");
  });

  it("turns wizard answers into a prompt with hints", () => {
    const { description, hints } = wizardToPrompt({
      mode: "wizard",
      businessType: "food",
      shopName: "",
      city: "Gweru",
      products: "sadza, stew",
      delivery: "both",
      deliveryNotes: "to offices",
    });
    expect(description).toContain("Gweru");
    expect(description).toContain("We deliver to offices");
    expect(hints).toMatchObject({ businessType: "food", city: "Gweru", delivery: "both" });
    expect(hints.shopName).toBeUndefined();
  });
});
