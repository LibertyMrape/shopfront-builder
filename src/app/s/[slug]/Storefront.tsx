"use client";

import Link from "next/link";
import { Bike, MapPin, MessageCircle, Plus, Search, ShoppingBag, Store } from "lucide-react";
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
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Preview. Only you can see this draft.{" "}
          {adminHref && (
            <Link href={adminHref} className="underline">
              Back to editor
            </Link>
          )}
        </div>
      )}

      <header className="bg-[var(--brand)] px-5 pt-5 pb-6 text-white">
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/15 text-2xl ring-1 ring-white/20">
            {shop.products[0]?.emoji ?? "🛍️"}
          </span>
          <div className="flex items-center gap-2">
            {adminHref && !preview && (
              <Link href={adminHref} className="rounded-lg bg-black/20 px-2.5 py-1 text-xs font-medium hover:bg-black/30">
                Edit
              </Link>
            )}
            <CurrencyToggle mode={mode} onChange={setMode} local={shop.currency} />
          </div>
        </div>
        <h1 className="mt-4 text-2xl leading-tight font-semibold tracking-tight" data-testid="shop-name">
          {shop.name}
        </h1>
        <p className="mt-1 text-sm text-white/80">{shop.tagline}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/85">
          <span className="inline-flex items-center gap-1.5 font-medium text-white">
            <span aria-hidden className={`size-2 rounded-full ${isOpen ? "bg-emerald-300" : "bg-white/40"}`} />
            {isOpen ? "Open now" : "Closed now"}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin aria-hidden className="size-3.5" />
            {shop.location.city}
          </span>
          {shop.delivery.some((d) => d.kind === "delivery") && (
            <span className="inline-flex items-center gap-1">
              <Bike aria-hidden className="size-3.5" />
              Delivers
            </span>
          )}
        </div>
      </header>

      <div className="sticky top-0 z-20 space-y-2.5 border-b border-zinc-200/70 bg-[var(--surface)]/95 px-4 pt-3 pb-2.5 backdrop-blur">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="search"
          className="input pl-9"
          placeholder={`Search ${shop.products.length} items…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search products"
        />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {[{ id: "all", name: "All" }, ...shop.categories].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                category === c.id ? "bg-zinc-900 text-white" : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-7 px-4 pt-4 pb-28">
        {sections.map((c) => (
          <section key={c.id}>
            <h2 className="mb-2.5 text-sm font-semibold text-zinc-900">{c.name}</h2>
            <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
              {c.products.map((p) => {
                const qty = qtyOf(p.id);
                return (
                  <li key={p.id} className="flex gap-3 p-3" data-testid="product">
                    <span
                      className="grid size-16 shrink-0 place-items-center rounded-lg text-3xl"
                      style={{ background: shop.theme.surface }}
                    >
                      {p.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="line-clamp-2 text-xs text-zinc-500">{p.description}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold tabular-nums">
                          {price(p.priceCents)}
                          {p.unit && <span className="ml-1 text-[11px] font-normal text-zinc-400">{p.unit}</span>}
                        </p>
                        {!p.inStock ? (
                          <span className="text-xs font-medium text-zinc-400">Sold out</span>
                        ) : qty > 0 ? (
                          <QtyStepper qty={qty} label={p.name} onChange={(n) => cart.setQty(p.id, n)} />
                        ) : (
                          <button
                            type="button"
                            onClick={() => cart.add(p.id)}
                            aria-label={`Add ${p.name}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--brand)] px-3 text-xs font-medium text-white hover:brightness-110"
                          >
                            <Plus aria-hidden className="size-3.5" />
                            Add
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
        {sections.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">No items match “{query}”.</p>}

        <section className="card space-y-4 text-sm">
          <h2 className="font-semibold">About {shop.name}</h2>
          <p className="text-zinc-600">{shop.description}</p>
          <div>
            <p className="font-medium">Opening hours</p>
            <p className="text-xs text-zinc-500">{hoursSummary}</p>
            <details className="mt-1 text-xs text-zinc-600">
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
            <p className="font-medium">Getting your order</p>
            <ul className="mt-1 space-y-1 text-xs text-zinc-600">
              {shop.delivery.map((d) => (
                <li key={d.id} className="flex items-center gap-1.5">
                  {d.kind === "pickup" ? <Store aria-hidden className="size-3.5 text-zinc-400" /> : <Bike aria-hidden className="size-3.5 text-zinc-400" />}
                  {d.label}, {d.feeCents ? price(d.feeCents) : "free"}, {d.eta}
                </li>
              ))}
            </ul>
          </div>
          {shop.whatsapp && (
            <a
              href={whatsappShareLink(`Hi ${shop.name}! I found your shop online.`, shop.whatsapp)}
              target="_blank"
              rel="noreferrer"
              className="btn w-full bg-[#25D366] text-white hover:brightness-95"
            >
              <MessageCircle aria-hidden />
              Chat on WhatsApp
            </a>
          )}
        </section>
        <p className="text-center text-xs text-zinc-400">
          Built with <Link href="/" className="underline">ShopFrontier</Link>
        </p>
      </div>

      {priced.itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md p-3">
          <button
            type="button"
            data-testid="view-cart"
            onClick={() => setSheetOpen(true)}
            className="flex h-12 w-full items-center justify-between rounded-xl bg-[var(--brand)] px-4 text-white shadow-lg"
          >
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              <ShoppingBag aria-hidden className="size-4" />
              View cart
              <span className="rounded-md bg-white/20 px-1.5 text-xs tabular-nums">{priced.itemCount}</span>
            </span>
            <span className="text-sm font-semibold tabular-nums">{price(priced.subtotalCents)}</span>
          </button>
        </div>
      )}

      {sheetOpen && (
        <div className="fixed inset-0 z-40 mx-auto flex max-w-md flex-col justify-end bg-black/50" onClick={() => setSheetOpen(false)}>
          <div
            role="dialog"
            aria-label="Your cart"
            className="max-h-[80dvh] overflow-y-auto rounded-t-2xl bg-white p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-zinc-200" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Your cart</h2>
              <button type="button" className="text-xs font-medium text-zinc-500 hover:text-zinc-900" onClick={cart.clear}>
                Clear
              </button>
            </div>
            <ul className="divide-y divide-zinc-100">
              {priced.items.map((i) => (
                <li key={i.productId} className="flex items-center gap-3 py-2.5">
                  <span className="text-2xl">{i.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{i.name}</p>
                    <p className="text-xs text-zinc-500">{price(i.unitCents)} each</p>
                  </div>
                  <QtyStepper qty={i.qty} label={i.name} onChange={(n) => cart.setQty(i.productId, n)} />
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-zinc-100 pt-3 text-sm font-semibold tabular-nums">
              <span>Subtotal</span>
              <span>{price(priced.subtotalCents)}</span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">Delivery fee is added at checkout.</p>
            <Link href={`/s/${shop.slug}/checkout`} className="btn-primary mt-4 h-11 w-full" data-testid="checkout">
              Checkout
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
