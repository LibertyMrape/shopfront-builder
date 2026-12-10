"use client";

import type { DisplayCurrency } from "@/lib/money";
import type { Currency } from "@/lib/schema";

export function CurrencyToggle({
  mode,
  onChange,
  local,
  className = "",
}: {
  mode: DisplayCurrency;
  onChange: (m: DisplayCurrency) => void;
  local: Currency;
  className?: string;
}) {
  if (local.code === "USD") return null;
  return (
    <div className={`inline-flex rounded-full bg-black/15 p-0.5 text-xs font-semibold ${className}`} role="group" aria-label="Display currency">
      {(["USD", "LOCAL"] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => onChange(m)}
          className={`rounded-full px-2.5 py-1 transition ${mode === m ? "bg-white text-slate-900 shadow" : "text-white/90"}`}
        >
          {m === "USD" ? "USD" : local.code}
        </button>
      ))}
    </div>
  );
}

export function QtyStepper({
  qty,
  onChange,
  label,
}: {
  qty: number;
  onChange: (qty: number) => void;
  label: string;
}) {
  return (
    <div className="inline-flex items-center rounded-full bg-[var(--brand)] text-white shadow-sm">
      <button type="button" aria-label={`Remove one ${label}`} className="h-8 w-8 text-lg leading-none" onClick={() => onChange(qty - 1)}>
        −
      </button>
      <span className="min-w-5 text-center text-sm font-bold" aria-live="polite">
        {qty}
      </span>
      <button type="button" aria-label={`Add one ${label}`} className="h-8 w-8 text-lg leading-none" onClick={() => onChange(qty + 1)}>
        +
      </button>
    </div>
  );
}
