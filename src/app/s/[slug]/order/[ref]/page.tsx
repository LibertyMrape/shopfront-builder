import type { Metadata } from "next";
import { Check, Clock, MessageCircle } from "lucide-react";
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
    <main className="flex flex-1 flex-col bg-zinc-50" style={{ ["--brand" as string]: shop.theme.primary }}>
      <section className="border-b border-zinc-200 bg-white px-5 pt-10 pb-7">
        <div className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
          <Check aria-hidden className="size-5" strokeWidth={2.5} />
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Order placed</h1>
        <p className="mt-1 text-sm text-zinc-600">
          {shop.name} has received your order{order.deliveryLabel ? ` for ${order.deliveryLabel.toLowerCase()}` : ""}.
        </p>
        <p
          className="mt-4 flex items-start gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-700"
          data-testid="payment-status"
        >
          <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-zinc-400" />
          {paymentNote}
        </p>
        <div className="mt-5">
          <p className="text-xs text-zinc-500">Order reference</p>
          <p className="mt-0.5 font-mono text-2xl font-semibold tracking-wider" data-testid="order-ref">
            {order.ref}
          </p>
        </div>
      </section>

      <div className="flex-1 space-y-4 px-4 py-5">
        <section className="card text-sm">
          <ul className="space-y-1.5">
            {order.items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-2">
                <span>
                  {i.emoji} {i.qty}× {i.name}
                </span>
                <span>{formatAmount(i.lineCents, USD)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-zinc-100 pt-3">
            <div className="flex justify-between text-zinc-600">
              <dt>Delivery</dt>
              <dd>{order.deliveryCents ? formatAmount(order.deliveryCents, USD) : "Free"}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Total</dt>
              <dd>{formatAmount(order.totalCents, USD)}</dd>
            </div>
            {local.code !== "USD" && (
              <div className="flex justify-between text-xs text-zinc-500">
                <dt>Local equivalent</dt>
                <dd>≈ {formatAmount(order.localTotal.amount, local)}</dd>
              </div>
            )}
            <div className="flex justify-between text-xs text-zinc-500">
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
            className="btn w-full bg-[#25D366] text-white hover:brightness-95"
          >
            <MessageCircle aria-hidden />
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
