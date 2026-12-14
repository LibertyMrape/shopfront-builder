import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatAmount, USD } from "@/lib/money";
import { isValidOrderRef } from "@/lib/payment";
import { whatsappShareLink } from "@/lib/share";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order placed" };

type Props = { params: Promise<{ slug: string; ref: string }> };

export default async function OrderPage({ params }: Props) {
  const { slug, ref } = await params;
  if (!isValidOrderRef(ref)) notFound();
  const [shop, order] = await Promise.all([store.getShopBySlug(slug), store.getOrderByRef(ref)]);
  if (!shop || !order || order.shopId !== shop.id) notFound();

  const local = { ...shop.currency };
  const paymentNote =
    order.status === "cancelled"
      ? "This order was cancelled by the shop."
      : order.status !== "pending"
        ? "Payment confirmed by the shop."
        : order.paymentMethod === "ecocash"
          ? "Waiting for the shop to confirm your EcoCash payment."
          : "Pay in cash when you collect or receive your order.";
  const message = `Hi ${shop.name}, I just placed order ${order.ref} (${formatAmount(order.totalCents, USD)}). Thank you!`;

  return (
    <main className="flex flex-1 flex-col bg-slate-50" style={{ ["--brand" as string]: shop.theme.primary }}>
      <section className="bg-[var(--brand)] px-6 pt-10 pb-8 text-center text-white">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-3xl text-emerald-600 shadow-lg">✓</div>
        <h1 className="mt-4 text-2xl font-extrabold">Order placed</h1>
        <p className="mt-1 text-sm text-white/85">
          {shop.name} has received your order{order.deliveryLabel ? ` · ${order.deliveryLabel}` : ""}.
        </p>
        <p className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-sm" data-testid="payment-status">
          {paymentNote}
        </p>
        <p className="mt-5 text-xs tracking-wide text-white/70 uppercase">Order reference</p>
        <p className="font-mono text-3xl font-black tracking-widest" data-testid="order-ref">
          {order.ref}
        </p>
      </section>

      <div className="flex-1 space-y-4 px-4 py-5">
        <section className="card text-sm">
          <ul className="space-y-1">
            {order.items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-2">
                <span>
                  {i.emoji} {i.qty}× {i.name}
                </span>
                <span>{formatAmount(i.lineCents, USD)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-slate-100 pt-3">
            <div className="flex justify-between text-slate-600">
              <dt>Delivery</dt>
              <dd>{order.deliveryCents ? formatAmount(order.deliveryCents, USD) : "Free"}</dd>
            </div>
            <div className="flex justify-between font-extrabold">
              <dt>Total</dt>
              <dd>{formatAmount(order.totalCents, USD)}</dd>
            </div>
            {local.code !== "USD" && (
              <div className="flex justify-between text-xs text-slate-500">
                <dt>Local equivalent</dt>
                <dd>≈ {formatAmount(order.localTotal.amount, local)}</dd>
              </div>
            )}
            <div className="flex justify-between text-xs text-slate-500">
              <dt>Payment</dt>
              <dd>{order.paymentMethod === "ecocash" ? `EcoCash · ${order.paymentRef ?? ""}` : order.paymentMethod === "cash" ? "Cash" : "—"}</dd>
            </div>
          </dl>
        </section>

        {shop.whatsapp && (
          <a
            href={whatsappShareLink(message, shop.whatsapp)}
            target="_blank"
            rel="noreferrer"
            className="btn w-full bg-[#25D366] text-white"
          >
            Send order to {shop.name} on WhatsApp
          </a>
        )}
        <Link href={`/s/${shop.slug}`} className="btn-ghost w-full">
          Back to shop
        </Link>
      </div>
    </main>
  );
}
