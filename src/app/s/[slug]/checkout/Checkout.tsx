"use client";

import { Banknote, Bike, ShoppingCart, Smartphone, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CurrencyToggle } from "@/components/ShopControls";
import { TopBar } from "@/components/TopBar";
import { useCart, useDisplayCurrency } from "@/components/useCart";
import { priceCart } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { DEFAULT_PAYMENTS, type PaymentMethod, type PublicShop } from "@/lib/schema";

export function Checkout({ shop }: { shop: PublicShop }) {
  const router = useRouter();
  const cart = useCart(shop.slug);
  const [mode, setMode] = useDisplayCurrency();
  const payments = shop.payments ?? DEFAULT_PAYMENTS;
  const methods: PaymentMethod[] = [
    ...(payments.cash ? (["cash"] as const) : []),
    ...(payments.ecocash.enabled ? (["ecocash"] as const) : []),
  ];
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    deliveryOptionId: shop.delivery[0]?.id ?? "",
    address: "",
    note: "",
    paymentMethod: (methods[0] ?? "cash") as PaymentMethod,
    paymentRef: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);

  const delivery = shop.delivery.find((d) => d.id === form.deliveryOptionId) ?? null;
  const priced = useMemo(() => priceCart(cart.lines, shop.products, delivery), [cart.lines, shop.products, delivery]);
  const price = (c: number) => formatPrice(c, mode, shop.currency);
  const style = { ["--brand" as string]: shop.theme.primary };

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.customerName.trim().length < 2) return setError("Please enter your name.");
    if (!/^\+?\d{9,15}$/.test(form.phone.replace(/[\s-]/g, ""))) return setError("Enter a valid phone number.");
    if (delivery?.kind === "delivery" && form.address.trim().length < 5) return setError("Please enter a delivery address.");
    if (form.paymentMethod === "ecocash" && form.paymentRef.trim().length < 4) {
      return setError("Enter the confirmation code from your EcoCash SMS.");
    }

    setPlacing(true);
    try {
      const res = await fetch(`/api/s/${shop.slug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: cart.lines }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "We couldn't place your order. Please try again.");
        return;
      }
      cart.clear();
      router.push(`/s/${shop.slug}/order/${body.ref}`);
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    } finally {
      setPlacing(false);
    }
  }

  if (cart.loaded && priced.items.length === 0) {
    return (
      <main className="flex flex-1 flex-col" style={style}>
        <TopBar title="Checkout" backHref={`/s/${shop.slug}`} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-zinc-100 text-zinc-500"><ShoppingCart aria-hidden className="size-5" /></span>
          <p className="font-semibold">Your cart is empty</p>
          <Link href={`/s/${shop.slug}`} className="btn-primary">
            Browse {shop.name}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-zinc-50" style={style}>
      <TopBar
        title="Checkout"
        backHref={`/s/${shop.slug}`}
        className="bg-[var(--brand)] text-white"
        right={<CurrencyToggle mode={mode} onChange={setMode} local={shop.currency} />}
      />
      <form onSubmit={placeOrder} className="flex flex-1 flex-col gap-4 px-4 py-4 pb-32">
        <section className="card">
          <h2 className="mb-2 text-sm font-semibold">Order from {shop.name}</h2>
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
          <dl className="mt-3 space-y-1 border-t border-zinc-100 pt-3 text-sm">
            <div className="flex justify-between text-zinc-600">
              <dt>Subtotal</dt>
              <dd>{price(priced.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between text-zinc-600">
              <dt>{delivery?.kind === "delivery" ? "Delivery" : "Pickup"}</dt>
              <dd>{priced.deliveryCents ? price(priced.deliveryCents) : "Free"}</dd>
            </div>
            <div className="flex justify-between pt-1 text-base font-semibold">
              <dt>Total</dt>
              <dd data-testid="total">{price(priced.totalCents)}</dd>
            </div>
          </dl>
        </section>

        <section className="card space-y-3">
          <h2 className="text-sm font-semibold">How would you like it?</h2>
          {shop.delivery.map((d) => (
            <label
              key={d.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                form.deliveryOptionId === d.id ? "border-[var(--brand)] ring-1 ring-[var(--brand)]" : "border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <input
                type="radio"
                name="delivery"
                checked={form.deliveryOptionId === d.id}
                onChange={() => setForm({ ...form, deliveryOptionId: d.id })}
                className="accent-[var(--brand)]"
              />
              {d.kind === "pickup" ? <Store aria-hidden className="size-5 text-zinc-500" /> : <Bike aria-hidden className="size-5 text-zinc-500" />}
              <span className="flex-1">
                <span className="block text-sm font-medium">{d.label}</span>
                <span className="block text-xs text-zinc-500">{d.eta}</span>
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
          <h2 className="text-sm font-semibold">Your details</h2>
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
              Phone number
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

        <section className="card space-y-3">
          <h2 className="text-sm font-semibold">How will you pay?</h2>
          {methods.map((m) => (
            <label
              key={m}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                form.paymentMethod === m ? "border-[var(--brand)] ring-1 ring-[var(--brand)]" : "border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <input
                type="radio"
                name="payment"
                checked={form.paymentMethod === m}
                onChange={() => setForm({ ...form, paymentMethod: m })}
                className="accent-[var(--brand)]"
                data-testid={`pay-${m}`}
              />
              {m === "cash" ? <Banknote aria-hidden className="size-5 text-zinc-500" /> : <Smartphone aria-hidden className="size-5 text-zinc-500" />}
              <span className="flex-1">
                <span className="block text-sm font-medium">{m === "cash" ? "Cash" : "EcoCash"}</span>
                <span className="block text-xs text-zinc-500">
                  {m === "cash"
                    ? delivery?.kind === "delivery"
                      ? "Pay when your order arrives"
                      : "Pay when you collect"
                    : "Send money now, then enter the code"}
                </span>
              </span>
            </label>
          ))}
          {form.paymentMethod === "ecocash" && (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm">
              <p>
                Send <strong>{price(priced.totalCents)}</strong> by EcoCash to{" "}
                <strong data-testid="ecocash-number">{payments.ecocash.number}</strong>
                {payments.ecocash.accountName ? ` (${payments.ecocash.accountName})` : ""}.
              </p>
              {shop.currency.code !== "USD" && mode !== "LOCAL" && (
                <p className="mt-1 text-xs text-zinc-500">
                  That&apos;s about {formatPrice(priced.totalCents, "LOCAL", shop.currency)}.
                </p>
              )}
              <label className="label mt-3" htmlFor="paymentRef">
                Confirmation code from the SMS
              </label>
              <input
                id="paymentRef"
                className="input font-mono uppercase"
                autoComplete="off"
                maxLength={40}
                value={form.paymentRef}
                onChange={(e) => setForm({ ...form, paymentRef: e.target.value })}
              />
              <p className="mt-1 text-xs text-zinc-500">The shop checks this code before preparing your order.</p>
            </div>
          )}
        </section>

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-zinc-200 bg-white p-3">
          <button type="submit" className="btn-primary h-11 w-full" data-testid="place-order" disabled={placing}>
            {placing ? "Placing order…" : `Place order · ${price(priced.totalCents)}`}
          </button>
        </div>
      </form>

    </main>
  );
}
