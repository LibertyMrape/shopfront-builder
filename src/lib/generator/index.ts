import type { GenerateInput, ShopDraft } from "../schema";
import { generateOfflineDraft, type GenerationHints } from "./offline";
import { generateWithOpenAI } from "./openai";
import { TEMPLATES } from "./templates";

export type GenerationResult = {
  draft: ShopDraft;
  source: "openai" | "offline";
  /** Present when OpenAI was configured but we fell back to the offline generator. */
  warning?: string;
};

/** Turn the 4-step wizard answers into a description + hints for the generators. */
export function wizardToPrompt(input: Extract<GenerateInput, { mode: "wizard" }>): {
  description: string;
  hints: GenerationHints;
} {
  const t = TEMPLATES[input.businessType];
  const parts = [`${t.label} business`];
  if (input.city) parts.push(`in ${input.city}`);
  let description = parts.join(" ");
  if (input.products) description += `. We sell ${input.products}`;
  if (input.delivery !== "pickup") description += `. We deliver${input.deliveryNotes ? ` ${input.deliveryNotes}` : ""}`;
  else description += ". Pickup only";
  return {
    description: `${description}.`,
    hints: {
      businessType: input.businessType,
      shopName: input.shopName || undefined,
      city: input.city || undefined,
      delivery: input.delivery,
    },
  };
}

export function inputToPrompt(input: GenerateInput): { description: string; hints: GenerationHints } {
  return input.mode === "describe" ? { description: input.description, hints: {} } : wizardToPrompt(input);
}

/**
 * Generate a shop draft. Uses OpenAI when OPENAI_API_KEY is set, and always
 * falls back to the deterministic offline generator so the app never breaks.
 */
export async function generateShopDraft(
  input: GenerateInput,
  env: Record<string, string | undefined> = process.env,
): Promise<GenerationResult> {
  const { description, hints } = inputToPrompt(input);
  const apiKey = env.OPENAI_API_KEY?.trim();
  if (apiKey && env.AI_PROVIDER !== "offline") {
    try {
      const draft = await generateWithOpenAI(description, hints, {
        apiKey,
        model: env.OPENAI_MODEL || undefined,
        baseUrl: env.OPENAI_BASE_URL || undefined,
      });
      return { draft, source: "openai" };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[generator] OpenAI failed, using offline generator: ${message}`);
      return { draft: generateOfflineDraft(description, hints), source: "offline", warning: message };
    }
  }
  return { draft: generateOfflineDraft(description, hints), source: "offline" };
}
