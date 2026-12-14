import { makeHours } from "../hours";
import { roundSuggestedPrice } from "../money";
import { DEFAULT_PAYMENTS, shopDraftSchema, type BusinessType, type DeliveryOption, type ShopDraft } from "../schema";
import { slugify } from "../slug";
import { detectRegion } from "./regions";
import { TEMPLATES, TEMPLATE_LIST, type BusinessTemplate, type TemplateCategory } from "./templates";

export type GenerationHints = {
  businessType?: BusinessType;
  shopName?: string;
  city?: string;
  delivery?: "pickup" | "delivery" | "both";
};

/** FNV-1a 32-bit hash — stable across runtimes, used to seed choices. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Small deterministic PRNG (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function mentions(text: string, keyword: string): boolean {
  return new RegExp(`\\b${escape(keyword.toLowerCase())}`).test(text);
}

/** Score each template by keyword hits; ties resolve to template order. */
export function detectBusinessType(description: string): { type: BusinessType; confidence: number } {
  const text = description.toLowerCase();
  let best: { type: BusinessType; score: number } = { type: "grocery", score: 0 };
  let total = 0;
  for (const t of TEMPLATE_LIST) {
    const score = t.keywords.reduce((s, k) => s + (mentions(text, k) ? 1 : 0), 0);
    total += score;
    if (score > best.score) best = { type: t.type, score };
  }
  return { type: best.type, confidence: total === 0 ? 0 : best.score / total };
}

/** Pull an explicit shop name out of text like: called "Mai Rudo's Veggies". */
export function extractShopName(description: string): string | null {
  const quoted = description.match(/["“]([^"”]{2,50})["”]/);
  if (quoted) return quoted[1].trim();
  const called = description.match(
    /\b(?:called|named|name is|shop is)\s+([A-Z][\w'’&.-]*(?:\s+[A-Z0-9][\w'’&.-]*){0,4})/,
  );
  if (called) return called[1].replace(/[.,!]+$/, "").trim();
  return null;
}

export function extractWhatsapp(description: string): string {
  const m = description.match(/(\+\d[\d\s]{8,16}\d)/);
  return m ? m[1].replace(/\s+/g, " ").trim() : "";
}

export function selectCategories(template: BusinessTemplate, description: string): TemplateCategory[] {
  const text = description.toLowerCase();
  const matched = template.categories.filter((c) => c.keywords.some((k) => mentions(text, k)));
  if (matched.length === 0) return template.categories;
  const chosen = [...matched];
  const count = () => chosen.reduce((n, c) => n + c.products.length, 0);
  for (const c of template.categories) {
    if (count() >= 6) break;
    if (!chosen.includes(c)) chosen.push(c);
  }
  // keep the template's natural ordering
  return template.categories.filter((c) => chosen.includes(c));
}

function deliveryOptions(
  template: BusinessTemplate,
  description: string,
  priceFactor: number,
  hint?: GenerationHints["delivery"],
): DeliveryOption[] {
  const text = description.toLowerCase();
  const noDelivery = /\b(no deliver|pick ?up only|collect(ion)? only|walk[- ]?in only)/.test(text);
  const wantsDelivery = /\bdeliver/.test(text);
  let offerDelivery = noDelivery ? false : wantsDelivery || template.delivery.offersDelivery;
  let offerPickup = true;
  if (hint === "pickup") offerDelivery = false;
  if (hint === "delivery") {
    offerDelivery = true;
    offerPickup = false;
  }
  if (hint === "both") offerDelivery = true;

  const free = /\bfree deliver/.test(text);
  let eta = template.delivery.eta;
  if (/\bweekend/.test(text)) eta = "Weekends only (Sat & Sun)";
  else if (/\bsame[- ]day/.test(text)) eta = "Same day";

  const options: DeliveryOption[] = [];
  if (offerPickup) {
    options.push({ id: "pickup", kind: "pickup", label: template.delivery.pickupLabel, feeCents: 0, eta: "Ready when you arrive" });
  }
  if (offerDelivery) {
    options.push({
      id: "delivery",
      kind: "delivery",
      label: template.delivery.deliveryLabel,
      feeCents: free ? 0 : roundSuggestedPrice(template.delivery.feeUsd * priceFactor),
      eta,
    });
  }
  return options;
}

const fill = (s: string, city: string) => s.replaceAll("{city}", city || "Town");

/**
 * Deterministic, offline shop generator. The same description always yields
 * the same shop, which keeps tests stable and the demo key-free.
 */
export function generateOfflineDraft(description: string, hints: GenerationHints = {}): ShopDraft {
  const normalized = description.trim().replace(/\s+/g, " ");
  const rand = seededRandom(hashString(normalized.toLowerCase()));
  const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

  const type = hints.businessType ?? detectBusinessType(normalized).type;
  const template = TEMPLATES[type];
  const detected = detectRegion(normalized);
  const { region } = detected;
  const location = hints.city?.trim() ? { ...detected.location, city: hints.city.trim() } : detected.location;

  const name = (hints.shopName?.trim() || extractShopName(normalized) || fill(pick(template.namePatterns), location.city)).slice(0, 60);
  const tagline = fill(pick(template.taglines), location.city);
  const theme = pick(template.themes);

  const categories = selectCategories(template, normalized);
  const usedIds = new Set<string>();
  const products = categories.flatMap((c) =>
    c.products.map((p) => {
      let pid = slugify(p.name);
      for (let n = 2; usedIds.has(pid); n++) pid = `${slugify(p.name)}-${n}`;
      usedIds.add(pid);
      return {
        id: pid,
        name: p.name,
        description: p.description,
        priceCents: roundSuggestedPrice(p.usd * region.priceFactor),
        categoryId: c.id,
        emoji: p.emoji,
        unit: p.unit,
        inStock: true,
      };
    }),
  );

  const draft: ShopDraft = {
    name,
    tagline,
    description: fill(template.description, location.city),
    businessType: type,
    location,
    theme,
    currency: { ...region.currency },
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    products,
    hours: makeHours(template.hours.weekday, template.hours.saturday, template.hours.sunday),
    delivery: deliveryOptions(template, normalized, region.priceFactor, hints.delivery),
    whatsapp: extractWhatsapp(normalized),
    payments: structuredClone(DEFAULT_PAYMENTS),
  };
  // Fail loudly in development/tests if a template ever drifts from the schema.
  return shopDraftSchema.parse(draft);
}
