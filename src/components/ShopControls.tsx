"use client";

import { Minus, Plus } from "lucide-react";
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
    <div className={`inline-flex rounded-lg bg-black/20 p-0.5 text-xs font-medium ${className}`} role="group" aria-label="Display currency">
      {(["USD", "LOCAL"] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => onChange(m)}
          className={`rounded-md px-2.5 py-1 transition-colors ${mode === m ? "bg-white text-zinc-900 shadow-xs" : "text-white/90"}`}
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
    <div className="inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-white text-zinc-900 shadow-xs">
      <button type="button" aria-label={`Remove one ${label}`} className="grid h-8 w-8 place-items-center rounded-l-lg hover:bg-zinc-50" onClick={() => onChange(qty - 1)}>
        <Minus aria-hidden className="size-3.5" />
      </button>
      <span className="min-w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button type="button" aria-label={`Add one ${label}`} className="grid h-8 w-8 place-items-center rounded-r-lg hover:bg-zinc-50" onClick={() => onChange(qty + 1)}>
        <Plus aria-hidden className="size-3.5" />
      </button>
    </div>
  );
}
