import type { Currency } from "./schema";

export type DisplayCurrency = "USD" | "LOCAL";

export const USD: Currency = { code: "USD", symbol: "$", ratePerUsd: 1 };

/** Convert US cents to the smallest displayable local amount (in local "cents"). */
export function usdCentsToLocalCents(usdCents: number, ratePerUsd: number): number {
  return Math.round(usdCents * ratePerUsd);
}

/** High-denomination currencies (UGX, TZS, NGN…) are shown without decimals. */
export function decimalsFor(currency: Currency): number {
  return currency.ratePerUsd >= 100 ? 0 : 2;
}

export function formatAmount(cents: number, currency: Currency): string {
  const decimals = decimalsFor(currency);
  const value = cents / 100;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(decimals === 0 ? Math.round(value) : value);
  const sep = currency.symbol.length > 1 && /[A-Za-z]$/.test(currency.symbol) ? " " : "";
  return `${currency.symbol}${sep}${formatted}`;
}

/** Format a USD-cent price in the chosen display currency. */
export function formatPrice(usdCents: number, mode: DisplayCurrency, local: Currency): string {
  if (mode === "USD" || local.code === "USD") return formatAmount(usdCents, USD);
  return formatAmount(usdCentsToLocalCents(usdCents, local.ratePerUsd), local);
}

/**
 * Round a raw suggested USD price to a "shelf friendly" value:
 * under $2 → nearest 5c, under $20 → nearest 25c, otherwise nearest 50c.
 */
export function roundSuggestedPrice(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) return 0;
  const step = usd < 2 ? 0.05 : usd < 20 ? 0.25 : 0.5;
  const rounded = Math.max(step, Math.round(usd / step) * step);
  return Math.round(rounded * 100);
}

/** Parse "12", "12.5", "12.50", "$12.50" into cents. Returns null when invalid. */
export function parseMoneyInput(input: string): number | null {
  const cleaned = input.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!/^\d{1,7}(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
