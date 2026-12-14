"use client";

import { Bike, Loader2, Repeat, Sparkles, Store } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TEMPLATE_LIST } from "@/lib/generator/templates";
import type { BusinessType, GenerateInput } from "@/lib/schema";

const EXAMPLES = [
  "I sell fresh vegetables and eggs in Harare, delivery on weekends",
  "Braids, nails and barber services in Bulawayo",
  "Phone screen and battery repairs plus chargers in Lusaka",
  "Home-cooked sadza meals and chicken & chips in Gweru, we deliver to offices",
];

const GENERATING_STEPS = [
  "Understanding your business…",
  "Choosing a name and colours…",
  "Building your catalogue…",
  "Suggesting prices…",
  "Setting hours and delivery…",
];

type Mode = "describe" | "wizard";

export function CreateShop() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("describe");
  const [description, setDescription] = useState("");
  const [step, setStep] = useState(0);
  const [wizard, setWizard] = useState({
    businessType: "" as BusinessType | "",
    shopName: "",
    city: "",
    products: "",
    delivery: "both" as "pickup" | "delivery" | "both",
    deliveryNotes: "",
  });
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function generate(input: GenerateInput) {
    setBusy(true);
    setError(null);
    setProgress(0);
    const timer = setInterval(() => setProgress((p) => Math.min(p + 1, GENERATING_STEPS.length - 1)), 600);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.details ? Object.values(body.details).join(" ") : body.error);
      router.push(`/admin/${body.id}?new=1&source=${body.source}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    } finally {
      clearInterval(timer);
    }
  }

  if (busy) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center" aria-live="polite">
        <div className="grid size-14 place-items-center rounded-xl border border-zinc-200 text-[var(--brand)]">
          <Loader2 aria-hidden className="size-6 animate-spin" />
        </div>
        <div>
          <p className="text-lg font-semibold">Building your shop</p>
          <p className="mt-1 text-sm text-zinc-500">{GENERATING_STEPS[progress]}</p>
        </div>
        <div className="w-full space-y-2">
          <div className="shimmer h-4 rounded" />
          <div className="shimmer h-4 w-5/6 rounded" />
          <div className="shimmer h-4 w-2/3 rounded" />
        </div>
      </div>
    );
  }

  const wizardSteps = [
    {
      title: "What kind of business?",
      valid: wizard.businessType !== "",
      body: (
        <div className="grid grid-cols-2 gap-3">
          {TEMPLATE_LIST.map((t) => (
            <button
              key={t.type}
              type="button"
              onClick={() => setWizard({ ...wizard, businessType: t.type })}
              className={`rounded-lg border p-3 text-left transition-colors ${
                wizard.businessType === t.type ? "border-[var(--brand)] ring-1 ring-[var(--brand)]" : "border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <span className="text-2xl">{t.emoji}</span>
              <span className="mt-1.5 block text-sm font-medium">{t.label}</span>
            </button>
          ))}
        </div>
      ),
    },
    {
      title: "Where are you?",
      valid: true,
      body: (
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="shopName">
              Shop name (optional)
            </label>
            <input
              id="shopName"
              className="input"
              placeholder="Leave blank and AI will suggest one"
              value={wizard.shopName}
              onChange={(e) => setWizard({ ...wizard, shopName: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="city">
              City / town
            </label>
            <input
              id="city"
              className="input"
              placeholder="e.g. Harare, Lusaka, Nairobi"
              value={wizard.city}
              onChange={(e) => setWizard({ ...wizard, city: e.target.value })}
            />
          </div>
        </div>
      ),
    },
    {
      title: "What do you sell?",
      valid: true,
      body: (
        <div>
          <label className="label" htmlFor="products">
            Main products or services
          </label>
          <textarea
            id="products"
            className="input min-h-28"
            placeholder="e.g. tomatoes, onions, eggs, maize meal"
            value={wizard.products}
            onChange={(e) => setWizard({ ...wizard, products: e.target.value })}
          />
          <p className="mt-2 text-xs text-zinc-500">Don&apos;t worry about prices. We&apos;ll suggest them and you can edit.</p>
        </div>
      ),
    },
    {
      title: "How do customers get their order?",
      valid: true,
      body: (
        <div className="space-y-3">
          {(
            [
              ["pickup", Store, "Pickup only"],
              ["delivery", Bike, "Delivery only"],
              ["both", Repeat, "Pickup and delivery"],
            ] as const
          ).map(([value, Icon, label]) => (
            <label
              key={value}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                wizard.delivery === value ? "border-[var(--brand)] ring-1 ring-[var(--brand)]" : "border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <input
                type="radio"
                name="delivery"
                className="sr-only"
                checked={wizard.delivery === value}
                onChange={() => setWizard({ ...wizard, delivery: value })}
              />
              <Icon aria-hidden className="size-5 text-zinc-500" />
              <span className="text-sm font-medium">{label}</span>
            </label>
          ))}
          {wizard.delivery !== "pickup" && (
            <input
              className="input"
              placeholder="Delivery notes, e.g. on weekends, free over $20"
              value={wizard.deliveryNotes}
              onChange={(e) => setWizard({ ...wizard, deliveryNotes: e.target.value })}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-1 flex-col px-5 py-5">
      <div className="grid grid-cols-2 rounded-lg bg-zinc-100 p-1 text-sm font-medium" role="tablist">
        {(
          [
            ["describe", "Describe it"],
            ["wizard", "Guided, 4 steps"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-md py-1.5 transition-colors ${mode === m ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500 hover:text-zinc-900"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {mode === "describe" ? (
        <form
          className="mt-5 flex flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            void generate({ mode: "describe", description });
          }}
        >
          <label className="label" htmlFor="description">
            Describe your business in a sentence
          </label>
          <textarea
            id="description"
            data-testid="description"
            className="input min-h-32 text-base leading-relaxed"
            placeholder="I sell fresh vegetables and eggs in Harare, delivery on weekends"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={600}
          />
          <p className="mt-5 text-sm text-zinc-500">Or start from an example</p>
          <div className="mt-2 flex flex-col gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setDescription(ex)}
                className="rounded-lg border border-zinc-200 px-3 py-2.5 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                {ex}
              </button>
            ))}
          </div>
          <div className="mt-auto pt-6">
            <button type="submit" className="btn-primary h-11 w-full" disabled={description.trim().length < 10}>
              <Sparkles aria-hidden />
                Generate my shop
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-5 flex flex-1 flex-col">
          <div className="mb-4 flex gap-1.5" aria-label={`Step ${step + 1} of 4`}>
            {wizardSteps.map((_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-[var(--brand)]" : "bg-zinc-200"}`} />
            ))}
          </div>
          <p className="text-xs text-zinc-500">Step {step + 1} of 4</p>
          <h2 className="mt-0.5 mb-5 text-xl font-semibold tracking-tight">{wizardSteps[step].title}</h2>
          {wizardSteps[step].body}
          <div className="mt-auto flex gap-3 pt-6">
            {step > 0 && (
              <button type="button" className="btn-ghost flex-1" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                className="btn-primary flex-1"
                disabled={!wizardSteps[step].valid}
                onClick={() => setStep(step + 1)}
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary flex-1"
                disabled={!wizard.businessType}
                onClick={() =>
                  wizard.businessType &&
                  void generate({ mode: "wizard", ...wizard, businessType: wizard.businessType })
                }
              >
                <Sparkles aria-hidden />
                Generate my shop
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
