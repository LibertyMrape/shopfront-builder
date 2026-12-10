import { z } from "zod";
import { makeHours } from "../hours";
import { roundSuggestedPrice } from "../money";
import { BUSINESS_TYPES, shopDraftSchema, type ShopDraft } from "../schema";
import { slugify } from "../slug";
import type { GenerationHints } from "./offline";
import { detectRegion, REGIONS } from "./regions";
import { TEMPLATES } from "./templates";

const span = z
  .object({ open: z.string().regex(/^\d{2}:\d{2}$/), close: z.string().regex(/^\d{2}:\d{2}$/) })
  .nullable();

/** The contract we ask the model to fill. Validated with zod before use. */
export const aiShopSchema = z.object({
  name: z.string().min(2).max(60),
  tagline: z.string().max(120),
  description: z.string().max(600),
  businessType: z.enum(BUSINESS_TYPES),
  city: z.string().max(60),
  country: z.string().max(60),
  theme: z.object({
    name: z.string().min(1).max(40),
    primary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    surface: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
  categories: z
    .array(
      z.object({
        name: z.string().min(1).max(40),
        products: z
          .array(
            z.object({
              name: z.string().min(1).max(80),
              description: z.string().max(280),
              priceUsd: z.number().positive().max(100000),
              emoji: z.string().min(1).max(16),
              unit: z.string().max(24).optional(),
            }),
          )
          .min(1)
          .max(12),
      }),
    )
    .min(1)
    .max(8),
  hours: z.object({ weekday: span, saturday: span, sunday: span }),
  delivery: z.object({
    pickup: z.boolean(),
    delivery: z.boolean(),
    deliveryFeeUsd: z.number().min(0).max(1000),
    eta: z.string().max(80),
  }),
});
export type AiShop = z.infer<typeof aiShopSchema>;

const SYSTEM_PROMPT = `You design mobile mini-shops for small businesses in Africa.
Return ONLY a JSON object with exactly these keys:
{
  "name": string (catchy, 2-40 chars; use the owner's shop name if given),
  "tagline": string (max 80 chars),
  "description": string (2 sentences, warm and local),
  "businessType": one of ${BUSINESS_TYPES.map((t) => `"${t}"`).join(", ")},
  "city": string, "country": string,
  "theme": { "name": string, "primary": "#RRGGBB", "accent": "#RRGGBB", "surface": "#RRGGBB" } (primary must have good contrast with white text; surface is a very light tint),
  "categories": [ { "name": string, "products": [ { "name": string, "description": string (max 140 chars), "priceUsd": number (realistic local street price in US dollars), "emoji": single emoji, "unit": string e.g. "per kg" } ] } ] (2-4 categories, 3-6 products each, only things this business plausibly sells),
  "hours": { "weekday": {"open":"HH:MM","close":"HH:MM"} | null, "saturday": ... | null, "sunday": ... | null },
  "delivery": { "pickup": boolean, "delivery": boolean, "deliveryFeeUsd": number, "eta": string }
}
Respect any details the owner gives (products, delivery days, location). No markdown, no commentary.`;

/** Map the model's loose output onto our strict, id-based ShopDraft. */
export function aiShopToDraft(ai: AiShop, originalText: string): ShopDraft {
  const region =
    REGIONS.find((r) => r.country.toLowerCase() === ai.country.toLowerCase()) ??
    detectRegion(`${ai.city} ${ai.country} ${originalText}`).region;
  const city = ai.city.trim() || region.cities[0];

  const usedCat = new Set<string>();
  const usedProd = new Set<string>();
  const uniq = (base: string, used: Set<string>) => {
    let id = slugify(base);
    for (let n = 2; used.has(id); n++) id = `${slugify(base)}-${n}`;
    used.add(id);
    return id;
  };

  const categories = ai.categories.map((c) => ({ id: uniq(c.name, usedCat), name: c.name, src: c }));
  const products = categories.flatMap((c) =>
    c.src.products.map((p) => ({
      id: uniq(p.name, usedProd),
      name: p.name,
      description: p.description,
      priceCents: roundSuggestedPrice(p.priceUsd),
      categoryId: c.id,
      emoji: p.emoji,
      unit: p.unit || undefined,
      inStock: true,
    })),
  );

  const t = TEMPLATES[ai.businessType];
  const delivery: ShopDraft["delivery"] = [];
  if (ai.delivery.pickup || !ai.delivery.delivery) {
    delivery.push({ id: "pickup", kind: "pickup", label: t.delivery.pickupLabel, feeCents: 0, eta: "Ready when you arrive" });
  }
  if (ai.delivery.delivery) {
    delivery.push({
      id: "delivery",
      kind: "delivery",
      label: t.delivery.deliveryLabel,
      feeCents: Math.round(ai.delivery.deliveryFeeUsd * 100),
      eta: ai.delivery.eta || t.delivery.eta,
    });
  }
  const toSpan = (s: AiShop["hours"]["weekday"]): [string, string] | null => (s ? [s.open, s.close] : null);

  return shopDraftSchema.parse({
    name: ai.name,
    tagline: ai.tagline,
    description: ai.description,
    businessType: ai.businessType,
    location: { city, country: region.country, timezone: region.timezone },
    theme: ai.theme,
    currency: { ...region.currency },
    categories: categories.map(({ id, name }) => ({ id, name })),
    products,
    hours: makeHours(toSpan(ai.hours.weekday), toSpan(ai.hours.saturday), toSpan(ai.hours.sunday)),
    delivery,
    whatsapp: "",
  });
}

function buildUserPrompt(description: string, hints: GenerationHints): string {
  const lines = [`Owner's description: ${description}`];
  if (hints.businessType) lines.push(`Business type: ${hints.businessType}`);
  if (hints.shopName) lines.push(`Shop name (use exactly): ${hints.shopName}`);
  if (hints.delivery) lines.push(`Fulfilment: ${hints.delivery}`);
  return lines.join("\n");
}

/**
 * Generate a shop with OpenAI chat completions in JSON mode.
 * Invalid output is fed back to the model once with the zod errors.
 */
export async function generateWithOpenAI(
  description: string,
  hints: GenerationHints,
  opts: { apiKey: string; model?: string; baseUrl?: string; fetchImpl?: typeof fetch },
): Promise<ShopDraft> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildUserPrompt(description, hints) },
  ];
  let lastError = "unknown error";
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetchImpl(`${opts.baseUrl ?? "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${opts.apiKey}` },
      body: JSON.stringify({
        model: opts.model ?? "gpt-4o-mini",
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`OpenAI request failed with HTTP ${res.status}`);
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = body.choices?.[0]?.message?.content ?? "";
    let json: unknown;
    try {
      json = JSON.parse(content);
    } catch {
      lastError = "Response was not valid JSON";
      messages.push({ role: "assistant", content }, { role: "user", content: `${lastError}. Return only the JSON object.` });
      continue;
    }
    const parsed = aiShopSchema.safeParse(json);
    if (parsed.success) {
      const draft = aiShopToDraft(parsed.data, description);
      if (hints.shopName) draft.name = hints.shopName;
      return draft;
    }
    lastError = parsed.error.issues
      .slice(0, 8)
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    messages.push(
      { role: "assistant", content },
      { role: "user", content: `The JSON failed validation: ${lastError}. Fix it and return the full JSON object.` },
    );
  }
  throw new Error(`OpenAI output failed validation: ${lastError}`);
}
