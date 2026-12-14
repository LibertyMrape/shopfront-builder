"use client";

import { Banknote, Inbox, Smartphone } from "lucide-react";
import { useMemo, useState } from "react";
import { formatAmount, USD } from "@/lib/money";
import type { Currency, Order, OrderStatus } from "@/lib/schema";

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "paid",
  paid: "preparing",
  preparing: "ready",
  ready: "completed",
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  paid: "bg-sky-50 text-sky-800 ring-sky-200",
  preparing: "bg-violet-50 text-violet-800 ring-violet-200",
  ready: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  cancelled: "bg-zinc-100 text-zinc-600 ring-zinc-200",
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  paid: "Confirm payment",
  preparing: "Mark preparing",
  ready: "Mark ready",
  completed: "Mark completed",
};

const OPEN: OrderStatus[] = ["pending", "paid", "preparing", "ready"];

const FILTERS = ["all", "open", "completed"] as const;

export function OrdersBoard({
  shopId,
  currency,
  initialOrders,
}: {
  shopId: string;
  currency: Currency;
  initialOrders: Order[];
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [busy, setBusy] = useState<string | null>(null);

  const stats = useMemo(() => {
    // Revenue only counts orders whose payment the owner has confirmed.
    const valid = orders.filter((o) => o.status !== "cancelled" && o.status !== "pending");
    const revenue = valid.reduce((s, o) => s + o.totalCents, 0);
    return {
      count: valid.length,
      revenue,
      open: orders.filter((o) => OPEN.includes(o.status)).length,
      avg: valid.length ? Math.round(revenue / valid.length) : 0,
    };
  }, [orders]);

  const visible = orders.filter((o) =>
    filter === "all" ? true : filter === "completed" ? o.status === "completed" : OPEN.includes(o.status),
  );

  async function setStatus(order: Order, status: OrderStatus) {
    setBusy(order.id);
    try {
      const res = await fetch(`/api/shops/${shopId}/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const updated = (await res.json()) as Order;
        setOrders((os) => os.map((o) => (o.id === updated.id ? updated : o)));
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex-1 px-4 py-4">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Orders" value={String(stats.count)} />
        <Stat label="Revenue" value={formatAmount(stats.revenue, USD)} />
        <Stat label="To fulfil" value={String(stats.open)} highlight={stats.open > 0} />
      </div>
      <p className="mt-2.5 text-xs text-zinc-500">
        Average order {formatAmount(stats.avg, USD)} · ≈ {formatAmount(Math.round(stats.revenue * currency.ratePerUsd), currency)} total
      </p>

      <div className="mt-5 inline-flex rounded-lg bg-zinc-100 p-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
              filter === f ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <ul className="mt-3 space-y-3" data-testid="orders-list">
        {visible.map((o) => (
          <li key={o.id} className="card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-medium">{o.ref}</p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {o.customerName} · {o.phone}
                </p>
                <p className="text-xs text-zinc-400">{new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
              <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[o.status]}`}>
                {STATUS_LABEL[o.status]}
              </span>
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              {o.items.map((i) => (
                <li key={i.productId} className="flex justify-between">
                  <span>
                    {i.emoji} {i.qty}× {i.name}
                  </span>
                  <span className="text-zinc-500">{formatAmount(i.lineCents, USD)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 text-sm">
              <span className="text-xs text-zinc-500">
                {o.deliveryLabel}
                {o.address ? ` · ${o.address}` : ""}
              </span>
              <span className="font-semibold tabular-nums">{formatAmount(o.totalCents, USD)}</span>
            </div>
            {(o.paymentMethod === "cash" || o.paymentMethod === "ecocash") && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-zinc-600" data-testid="order-payment">
                {o.paymentMethod === "cash" ? (
                  <>
                    <Banknote aria-hidden className="size-3.5 shrink-0 text-zinc-400" />
                    Cash on collection or delivery
                  </>
                ) : (
                  <>
                    <Smartphone aria-hidden className="size-3.5 shrink-0 text-zinc-400" />
                    EcoCash · code <span className="font-mono font-semibold">{o.paymentRef}</span>
                    {o.status === "pending" && " · check it matches your EcoCash SMS"}
                  </>
                )}
              </p>
            )}
            {o.note && <p className="mt-2 rounded-md border border-zinc-100 bg-zinc-50 p-2 text-xs text-zinc-600">“{o.note}”</p>}
            {NEXT_STATUS[o.status] && (
              <div className="mt-3 flex gap-2">
                <button
                  className="btn-primary btn-sm h-9 flex-1"
                  disabled={busy === o.id}
                  onClick={() => void setStatus(o, NEXT_STATUS[o.status]!)}
                >
                  {ACTION_LABEL[NEXT_STATUS[o.status]!]}
                </button>
                <button className="btn-ghost btn-sm h-9" disabled={busy === o.id} onClick={() => void setStatus(o, "cancelled")}>
                  Cancel
                </button>
              </div>
            )}
          </li>
        ))}
        {visible.length === 0 && (
          <li className="flex flex-col items-center gap-3 py-14 text-center text-sm text-zinc-500">
            <span className="grid size-11 place-items-center rounded-full bg-zinc-100 text-zinc-500">
              <Inbox aria-hidden className="size-5" />
            </span>
            No orders here yet. Share your shop link to get your first sale.
          </li>
        )}
      </ul>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-xs">
      <p className="flex items-center gap-1.5 text-xs text-zinc-500">
        {highlight && <span aria-hidden className="size-1.5 rounded-full bg-amber-500" />}
        {label}
      </p>
      <p className="mt-1 truncate text-lg font-semibold tracking-tight tabular-nums">{value}</p>
    </div>
  );
}
