"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CurrencyToggle, QtyStepper } from "@/components/ShopControls";
import { useCart, useDisplayCurrency } from "@/components/useCart";
import { priceCart } from "@/lib/cart";
import { DAY_LABELS } from "@/lib/hours";
import { formatPrice } from "@/lib/money";
import type { PublicShop } from "@/lib/schema";
import { whatsappShareLink } from "@/lib/share";

export function Storefront({
  shop,
  isOpen,
  hoursSummary,
  preview,
  adminHref,
}: {
  shop: PublicShop;
  isOpen: boolean;
  hoursSummary: string;
  preview: boolean;
  adminHref: string | null;
}) {
  const cart = useCart(shop.slug);
  const [mode, setMode] = useDisplayCurrency();
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const price = (cents: number) => formatPrice(cents, mode, shop.currency);
  const priced = useMemo(() => priceCart(cart.lines, shop.products), [cart.lines, shop.products]);
  const qtyOf = (id: string) => cart.lines.find((l) => l.productId === id)?.qty ?? 0;

  const q = query.trim().toLowerCase();
  const sections = shop.categories
    .filter((c) => category === "all" || c.id === category)
    .map((c) => ({
      ...c,
      products: shop.products.filter(
        (p) => p.categoryId === c.id && (!q || `${p.name} ${p.description}`.toLowerCase().includes(q)),
      ),
    }))
    .filter((c) => c.products.length > 0);

  const style = {
    ["--brand" as string]: shop.theme.primary,
    ["--accent" as string]: shop.theme.accent,
    ["--surface" as string]: shop.theme.surface,
  };

  return (
    <main className="flex flex-1 flex-col bg-[var(--surface)]" style={style}>
      {preview && (
        <div className="bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-amber-950">
          Preview — only you can see this draft.{" "}
          {adminHref && (
            <Link href={adminHref} className="underline">
              Back to editor
            </Link>
          )}
        </div>
      )}

      <header className="relative overflow-hidden bg-[var(--brand)] px-5 pt-5 pb-6 text-white">
        <div className="flex items-start justify-between gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-3xl shadow-inner">
            {shop.products[0]?.emoji ?? "🛍️"}
          </span>
          <div className="flex items-center gap-2">
            {adminHref && !preview && (
              <Link href={adminHref} className="rounded-full bg-black/15 px-2.5 py-1 text-xs font-semibold">
                Edit
              </Link>
            )}
            <CurrencyToggle mode={mode} onChange={setMode} local={shop.currency} />
          </div>
        </div>
        <h1 className="mt-3 text-2xl leading-tight font-extrabold" data-testid="shop-name">
          {shop.name}
        </h1>
        <p className="mt-1 text-sm text-white/85">{shop.tagline}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-2 py-0.5 font-semibold ${isOpen ? "bg-emerald-400 text-emerald-950" : "bg-white/20"}`}>
            {isOpen ? "● Open now" : "Closed now"}
          </span>
          <span className="text-white/85">📍 {shop.location.city}</span>
          {shop.delivery.some((d) => d.kind === "delivery") && <span className="text-white/85">🛵 Delivers</span>}
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-6 -bottom-8 h-32 w-32 rounded-full bg-[var(--accent)] opacity-30" />
      </header>

      <div className="sticky top-0 z-20 space-y-2 bg-[var(--surface)]/95 px-4 pt-3 pb-2 backdrop-blur">
        <input
          type="search"
          className="input rounded-full bg-white"
          placeholder={`Search ${shop.products.length} items…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search products"
        />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {[{ id: "all", name: "All" }, ...shop.categories].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                category === c.id ? "bg-[var(--brand)] text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-6 px-4 pt-2 pb-28">
        {sections.map((c) => (
          <section key={c.id}>
            <h2 className="mb-2 text-sm font-bold tracking-wide text-slate-600 uppercase">{c.name}</h2>
            <ul className="space-y-2">
              {c.products.map((p) => {
                const qty = qtyOf(p.id);
                return (
                  <li key={p.id} className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm" data-testid="product">
                    <span
                      className="grid h-16 w-16 shrink-0 place-items-center rounded-xl text-3xl"
                      style={{ background: shop.theme.surface }}
                    >
                      {p.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{p.name}</p>
                      <p className="line-clamp-2 text-xs text-slate-500">{p.description}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <p className="text-sm font-bold">
                          {price(p.priceCents)}
                          {p.unit && <span className="ml-1 text-[11px] font-normal text-slate-400">{p.unit}</span>}
                        </p>
                        {!p.inStock ? (
                          <span className="text-xs font-semibold text-slate-400">Sold out</span>
                        ) : qty > 0 ? (
                          <QtyStepper qty={qty} label={p.name} onChange={(n) => cart.setQty(p.id, n)} />
                        ) : (
                          <button
                            type="button"
                            onClick={() => cart.add(p.id)}
                            aria-label={`Add ${p.name}`}
                            className="rounded-full bg-[var(--brand)] px-3 py-1.5 text-xs font-bold text-white shadow-sm active:scale-95"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {sections.length === 0 && <p className="py-10 text-center text-sm text-slate-500">No items match “{query}”.</p>}

        <section className="space-y-3 rounded-2xl bg-white p-4 text-sm shadow-sm">
          <h2 className="font-bold">About {shop.name}</h2>
          <p className="text-slate-600">{shop.description}</p>
          <div>
            <p className="font-semibold">Opening hours</p>
            <p className="text-xs text-slate-500">{hoursSummary}</p>
            <details className="mt-1 text-xs text-slate-600">
              <summary className="cursor-pointer text-[var(--brand)]">Full week</summary>
              <ul className="mt-1">
                {shop.hours.map((h) => (
                  <li key={h.day} className="flex justify-between">
                    <span>{DAY_LABELS[h.day]}</span>
                    <span>{h.closed ? "Closed" : `${h.open} – ${h.close}`}</span>
                  </li>
                ))}
              </ul>
            </details>
          </div>
          <div>
            <p className="font-semibold">Getting your order</p>
            <ul className="text-xs text-slate-600">
              {shop.delivery.map((d) => (
                <li key={d.id}>
                  {d.kind === "pickup" ? "🏪" : "🛵"} {d.label} — {d.feeCents ? price(d.feeCents) : "free"} · {d.eta}
                </li>
              ))}
            </ul>
          </div>
          {shop.whatsapp && (
            <a
              href={whatsappShareLink(`Hi ${shop.name}! I found your shop online.`, shop.whatsapp)}
              target="_blank"
              rel="noreferrer"
              className="btn w-full bg-[#25D366] py-2 text-white"
            >
              Chat on WhatsApp
            </a>
          )}
        </section>
        <p className="text-center text-[11px] text-slate-400">
          Built with <Link href="/" className="underline">Shopfront Builder</Link>
        </p>
      </div>

      {priced.itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md p-3">
          <button
            type="button"
            data-testid="view-cart"
            onClick={() => setSheetOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--brand)] px-4 py-3.5 text-white shadow-xl"
          >
            <span className="rounded-lg bg-white/20 px-2 py-0.5 text-sm font-bold">{priced.itemCount}</span>
            <span className="font-semibold">View cart</span>
            <span className="font-bold">{price(priced.subtotalCents)}</span>
          </button>
        </div>
      )}

      {sheetOpen && (
        <div className="fixed inset-0 z-40 mx-auto flex max-w-md flex-col justify-end bg-black/40" onClick={() => setSheetOpen(false)}>
          <div
            role="dialog"
            aria-label="Your cart"
            className="max-h-[80dvh] overflow-y-auto rounded-t-3xl bg-white p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Your cart</h2>
              <button type="button" className="text-xs text-slate-500 underline" onClick={cart.clear}>
                Clear
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {priced.items.map((i) => (
                <li key={i.productId} className="flex items-center gap-3 py-2.5">
                  <span className="text-2xl">{i.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{i.name}</p>
                    <p className="text-xs text-slate-500">{price(i.unitCents)} each</p>
                  </div>
                  <QtyStepper qty={i.qty} label={i.name} onChange={(n) => cart.setQty(i.productId, n)} />
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-base font-bold">
              <span>Subtotal</span>
              <span>{price(priced.subtotalCents)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Delivery fee is added at checkout.</p>
            <Link href={`/s/${shop.slug}/checkout`} className="btn-primary mt-4 w-full text-base" data-testid="checkout">
              Checkout
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
