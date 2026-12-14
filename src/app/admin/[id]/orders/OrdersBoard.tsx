"use client";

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
  pending: "bg-rose-100 text-rose-800",
  paid: "bg-sky-100 text-sky-800",
  preparing: "bg-amber-100 text-amber-800",
  ready: "bg-violet-100 text-violet-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-slate-200 text-slate-600",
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
      <p className="mt-2 text-xs text-slate-500">
        Average order {formatAmount(stats.avg, USD)} · ≈ {formatAmount(Math.round(stats.revenue * currency.ratePerUsd), currency)} total
      </p>

      <div className="mt-4 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
              filter === f ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"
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
                <p className="font-mono text-sm font-bold">{o.ref}</p>
                <p className="text-xs text-slate-500">
                  {o.customerName} · {o.phone}
                </p>
                <p className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>
                {STATUS_LABEL[o.status]}
              </span>
            </div>
            <ul className="mt-2 space-y-0.5 text-sm">
              {o.items.map((i) => (
                <li key={i.productId} className="flex justify-between">
                  <span>
                    {i.emoji} {i.qty}× {i.name}
                  </span>
                  <span className="text-slate-500">{formatAmount(i.lineCents, USD)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
              <span className="text-xs text-slate-500">
                {o.deliveryLabel}
                {o.address ? ` · ${o.address}` : ""}
              </span>
              <span className="font-bold">{formatAmount(o.totalCents, USD)}</span>
            </div>
            {(o.paymentMethod === "cash" || o.paymentMethod === "ecocash") && (
              <p className="mt-1 text-xs text-slate-600" data-testid="order-payment">
                {o.paymentMethod === "cash" ? (
                  "💵 Cash on collection or delivery"
                ) : (
                  <>
                    📱 EcoCash · code <span className="font-mono font-semibold">{o.paymentRef}</span>
                    {o.status === "pending" && " · check it matches your EcoCash SMS"}
                  </>
                )}
              </p>
            )}
            {o.note && <p className="mt-1 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">“{o.note}”</p>}
            {NEXT_STATUS[o.status] && (
              <div className="mt-3 flex gap-2">
                <button
                  className="btn-primary flex-1 py-2"
                  disabled={busy === o.id}
                  onClick={() => void setStatus(o, NEXT_STATUS[o.status]!)}
                >
                  {ACTION_LABEL[NEXT_STATUS[o.status]!]}
                </button>
                <button className="btn-ghost py-2" disabled={busy === o.id} onClick={() => void setStatus(o, "cancelled")}>
                  Cancel
                </button>
              </div>
            )}
          </li>
        ))}
        {visible.length === 0 && (
          <li className="py-12 text-center text-sm text-slate-500">
            <span className="block text-4xl">📭</span>
            No orders here yet. Share your shop link to get your first sale!
          </li>
        )}
      </ul>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl p-3 ${highlight ? "bg-[var(--brand)] text-white" : "bg-white ring-1 ring-slate-200"}`}>
      <p className={`text-[11px] font-semibold uppercase ${highlight ? "text-white/80" : "text-slate-500"}`}>{label}</p>
      <p className="mt-0.5 truncate text-lg font-extrabold">{value}</p>
    </div>
  );
}
