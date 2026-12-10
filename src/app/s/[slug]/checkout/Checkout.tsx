"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CurrencyToggle } from "@/components/ShopControls";
import { TopBar } from "@/components/TopBar";
import { useCart, useDisplayCurrency } from "@/components/useCart";
import { priceCart } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import type { PublicShop } from "@/lib/schema";

const KEYPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

export function Checkout({ shop }: { shop: PublicShop }) {
  const router = useRouter();
  const cart = useCart(shop.slug);
  const [mode, setMode] = useDisplayCurrency();
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    deliveryOptionId: shop.delivery[0]?.id ?? "",
    address: "",
    note: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [paying, setPaying] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const delivery = shop.delivery.find((d) => d.id === form.deliveryOptionId) ?? null;
  const priced = useMemo(() => priceCart(cart.lines, shop.products, delivery), [cart.lines, shop.products, delivery]);
  const price = (c: number) => formatPrice(c, mode, shop.currency);
  const style = { ["--brand" as string]: shop.theme.primary };

  function openPin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.customerName.trim().length < 2) return setError("Please enter your name.");
    if (!/^\+?\d{9,15}$/.test(form.phone.replace(/[\s-]/g, ""))) return setError("Enter a valid mobile-money number.");
    if (delivery?.kind === "delivery" && form.address.trim().length < 5) return setError("Please enter a delivery address.");
    setPin("");
    setPinError(null);
    setPinOpen(true);
  }

  async function pay(fullPin: string) {
    setPaying(true);
    setPinError(null);
    try {
      const res = await fetch(`/api/s/${shop.slug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: cart.lines, pin: fullPin }),
      });
      const body = await res.json();
      if (!res.ok) {
        setPinError(body.error ?? "Payment failed");
        setPin("");
        return;
      }
      cart.clear();
      router.push(`/s/${shop.slug}/order/${body.ref}`);
    } catch {
      setPinError("Network error — please try again.");
      setPin("");
    } finally {
      setPaying(false);
    }
  }

  function press(key: string) {
    if (paying) return;
    if (key === "⌫") return setPin((p) => p.slice(0, -1));
    if (!/^\d$/.test(key) || pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    if (next.length === 4) void pay(next);
  }

  if (cart.loaded && priced.items.length === 0) {
    return (
      <main className="flex flex-1 flex-col" style={style}>
        <TopBar title="Checkout" backHref={`/s/${shop.slug}`} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <span className="text-5xl">🛒</span>
          <p className="font-semibold">Your cart is empty</p>
          <Link href={`/s/${shop.slug}`} className="btn-primary">
            Browse {shop.name}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-slate-50" style={style}>
      <TopBar
        title="Checkout"
        backHref={`/s/${shop.slug}`}
        className="bg-[var(--brand)] text-white"
        right={<CurrencyToggle mode={mode} onChange={setMode} local={shop.currency} />}
      />
      <form onSubmit={openPin} className="flex flex-1 flex-col gap-4 px-4 py-4 pb-32">
        <section className="card">
          <h2 className="mb-2 text-sm font-bold">Order from {shop.name}</h2>
          <ul className="space-y-1 text-sm">
            {priced.items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-2">
                <span className="truncate">
                  {i.emoji} {i.qty}× {i.name}
                </span>
                <span className="shrink-0">{price(i.lineCents)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd>{price(priced.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt>{delivery?.kind === "delivery" ? "Delivery" : "Pickup"}</dt>
              <dd>{priced.deliveryCents ? price(priced.deliveryCents) : "Free"}</dd>
            </div>
            <div className="flex justify-between text-base font-extrabold">
              <dt>Total</dt>
              <dd data-testid="total">{price(priced.totalCents)}</dd>
            </div>
          </dl>
        </section>

        <section className="card space-y-3">
          <h2 className="text-sm font-bold">How would you like it?</h2>
          {shop.delivery.map((d) => (
            <label
              key={d.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 ${
                form.deliveryOptionId === d.id ? "border-[var(--brand)]" : "border-slate-200"
              }`}
            >
              <input
                type="radio"
                name="delivery"
                checked={form.deliveryOptionId === d.id}
                onChange={() => setForm({ ...form, deliveryOptionId: d.id })}
                className="accent-[var(--brand)]"
              />
              <span className="text-xl">{d.kind === "pickup" ? "🏪" : "🛵"}</span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">{d.label}</span>
                <span className="block text-xs text-slate-500">{d.eta}</span>
              </span>
              <span className="text-sm font-semibold">{d.feeCents ? price(d.feeCents) : "Free"}</span>
            </label>
          ))}
          {delivery?.kind === "delivery" && (
            <div>
              <label className="label" htmlFor="address">
                Delivery address
              </label>
              <textarea
                id="address"
                className="input min-h-16"
                placeholder="House number, street, suburb, landmark"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          )}
        </section>

        <section className="card space-y-3">
          <h2 className="text-sm font-bold">Your details</h2>
          <div>
            <label className="label" htmlFor="customerName">
              Name
            </label>
            <input
              id="customerName"
              className="input"
              autoComplete="name"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="phone">
              Mobile-money number
            </label>
            <input
              id="phone"
              className="input"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+263 77 123 4567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="note">
              Note for the shop (optional)
            </label>
            <input id="note" className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
        </section>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-slate-200 bg-white p-3">
          <button type="submit" className="btn-primary w-full text-base" data-testid="pay">
            📱 Pay {price(priced.totalCents)} with mobile money
          </button>
          <p className="mt-1 text-center text-[11px] text-slate-400">Simulated payment — no real money moves.</p>
        </div>
      </form>

      {pinOpen && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-end bg-black/50">
          <div role="dialog" aria-label="Confirm payment" className="rounded-t-3xl bg-white p-5 pb-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Mobile money · Demo wallet</p>
              <button type="button" className="text-sm text-slate-500" onClick={() => setPinOpen(false)} disabled={paying}>
                Cancel
              </button>
            </div>
            <p className="mt-3 text-center text-sm text-slate-600">Pay {shop.name}</p>
            <p className="text-center text-3xl font-extrabold">{price(priced.totalCents)}</p>
            <p className="mt-1 text-center text-xs text-slate-500">From {form.phone}</p>

            <p className="mt-4 text-center text-sm font-semibold">Enter your 4-digit wallet PIN</p>
            <div className="mt-2 flex justify-center gap-3" aria-label={`${pin.length} of 4 digits entered`}>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`h-4 w-4 rounded-full border-2 border-[var(--brand)] ${i < pin.length ? "bg-[var(--brand)]" : ""}`}
                />
              ))}
            </div>
            {paying && <p className="mt-2 text-center text-xs text-slate-500">Approving payment…</p>}
            {pinError && (
              <p role="alert" className="mt-2 text-center text-xs font-semibold text-red-600">
                {pinError}
              </p>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {KEYPAD.map((k, i) =>
                k ? (
                  <button
                    key={i}
                    type="button"
                    aria-label={k === "⌫" ? "Delete digit" : `Digit ${k}`}
                    onClick={() => press(k)}
                    disabled={paying}
                    className="h-14 rounded-2xl bg-slate-100 text-xl font-semibold active:bg-slate-200"
                  >
                    {k}
                  </button>
                ) : (
                  <span key={i} />
                ),
              )}
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-400">Demo: any PIN approves · 0000 is declined</p>
          </div>
        </div>
      )}
    </main>
  );
}
