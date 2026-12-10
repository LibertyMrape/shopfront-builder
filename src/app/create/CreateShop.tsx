"use client";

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
        <div className="relative grid h-24 w-24 place-items-center rounded-3xl bg-indigo-50 text-5xl">
          <span className="animate-bounce">✨</span>
        </div>
        <div>
          <p className="text-lg font-bold">Building your shop</p>
          <p className="mt-1 text-sm text-slate-500">{GENERATING_STEPS[progress]}</p>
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
              className={`rounded-2xl border-2 p-3 text-left transition ${
                wizard.businessType === t.type ? "border-indigo-600 bg-indigo-50" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="text-2xl">{t.emoji}</span>
              <span className="mt-1 block text-sm font-semibold">{t.label}</span>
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
          <p className="mt-2 text-xs text-slate-500">Don&apos;t worry about prices — we&apos;ll suggest them and you can edit.</p>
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
              ["pickup", "🏪", "Pickup only"],
              ["delivery", "🛵", "Delivery only"],
              ["both", "🔁", "Pickup and delivery"],
            ] as const
          ).map(([value, emoji, label]) => (
            <label
              key={value}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 ${
                wizard.delivery === value ? "border-indigo-600 bg-indigo-50" : "border-slate-200"
              }`}
            >
              <input
                type="radio"
                name="delivery"
                className="sr-only"
                checked={wizard.delivery === value}
                onChange={() => setWizard({ ...wizard, delivery: value })}
              />
              <span className="text-xl">{emoji}</span>
              <span className="text-sm font-semibold">{label}</span>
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
      <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold" role="tablist">
        {(
          [
            ["describe", "💬 Describe it"],
            ["wizard", "🧭 Guided (4 steps)"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg py-2 transition ${mode === m ? "bg-white shadow-sm" : "text-slate-500"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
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
            className="input min-h-32 text-base"
            placeholder="I sell fresh vegetables and eggs in Harare, delivery on weekends"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={600}
          />
          <p className="mt-4 text-xs font-semibold text-slate-500 uppercase">Try an example</p>
          <div className="mt-2 flex flex-col gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setDescription(ex)}
                className="rounded-xl border border-dashed border-slate-300 px-3 py-2 text-left text-sm text-slate-600 hover:border-indigo-400 hover:bg-indigo-50"
              >
                “{ex}”
              </button>
            ))}
          </div>
          <div className="mt-auto pt-6">
            <button type="submit" className="btn-primary w-full text-base" disabled={description.trim().length < 10}>
              ✨ Generate my shop
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-5 flex flex-1 flex-col">
          <div className="mb-4 flex gap-1.5" aria-label={`Step ${step + 1} of 4`}>
            {wizardSteps.map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-indigo-600" : "bg-slate-200"}`} />
            ))}
          </div>
          <p className="text-xs font-semibold text-slate-500">Step {step + 1} of 4</p>
          <h2 className="mb-4 text-xl font-bold">{wizardSteps[step].title}</h2>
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
                ✨ Generate my shop
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
