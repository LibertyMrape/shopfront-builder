"use client";

import { useCallback, useEffect, useState } from "react";
import { addToCart as add, setQty as set, type CartLine } from "@/lib/cart";
import type { DisplayCurrency } from "@/lib/money";

const cartKey = (slug: string) => `sfb_cart_${slug}`;
const CURRENCY_KEY = "sfb_currency";

/** Cart persisted per shop in localStorage, so it survives reloads and the checkout page. */
export function useCart(slug: string) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(cartKey(slug));
      if (raw) setLines(JSON.parse(raw) as CartLine[]);
    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
  }, [slug]);

  useEffect(() => {
    if (loaded) localStorage.setItem(cartKey(slug), JSON.stringify(lines));
  }, [slug, lines, loaded]);

  return {
    lines,
    loaded,
    add: useCallback((productId: string) => setLines((l) => add(l, productId)), []),
    setQty: useCallback((productId: string, qty: number) => setLines((l) => set(l, productId, qty)), []),
    clear: useCallback(() => {
      setLines([]);
      localStorage.removeItem(cartKey(slug));
    }, [slug]),
  };
}

export function useDisplayCurrency() {
  const [mode, setMode] = useState<DisplayCurrency>("USD");
  useEffect(() => {
    const saved = localStorage.getItem(CURRENCY_KEY);
    if (saved === "USD" || saved === "LOCAL") setMode(saved);
  }, []);
  const update = useCallback((m: DisplayCurrency) => {
    setMode(m);
    localStorage.setItem(CURRENCY_KEY, m);
  }, []);
  return [mode, update] as const;
}
