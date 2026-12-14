"use client";

import { Banknote, Bike, ExternalLink, Rocket, Smartphone, Sparkles, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { TEMPLATE_LIST } from "@/lib/generator/templates";
import { DAY_LABELS } from "@/lib/hours";
import { formatAmount, usdCentsToLocalCents } from "@/lib/money";
import type { Category, DeliveryOption, Product, PublicShop, ShopDraft } from "@/lib/schema";
import { whatsappShareLink } from "@/lib/share";
import { slugify } from "@/lib/slug";

type Tab = "details" | "products" | "hours" | "payments" | "share";
const TABS: [Tab, string][] = [
  ["details", "Details"],
  ["products", "Products"],
  ["hours", "Hours & delivery"],
  ["payments", "Payments"],
  ["share", "Share"],
];

const THEME_PRESETS = TEMPLATE_LIST.flatMap((t) => t.themes);

function toDraft(s: PublicShop): ShopDraft {
  return {
    name: s.name,
    tagline: s.tagline,
    description: s.description,
    businessType: s.businessType,
    location: s.location,
    theme: s.theme,
    currency: s.currency,
    categories: s.categories,
    products: s.products,
    hours: s.hours,
    delivery: s.delivery,
    whatsapp: s.whatsapp,
    payments: s.payments,
  };
}

function uniqueId(base: string, taken: string[]): string {
  const root = slugify(base) || "item";
  let id = root;
  for (let n = 2; taken.includes(id); n++) id = `${root}-${n}`;
  return id;
}

export function Editor({
  initialShop,
  shopUrl,
  qrSvg,
  orderCount,
  justCreated,
  generatedBy,
}: {
  initialShop: PublicShop;
  shopUrl: string;
  qrSvg: string;
  orderCount: number;
  justCreated: boolean;
  generatedBy: "openai" | "offline" | null;
}) {
  const [shop, setShop] = useState(initialShop);
  const [draft, setDraft] = useState<ShopDraft>(() => toDraft(initialShop));
  const [tab, setTab] = useState<Tab>("details");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(justCreated ? "Your shop is ready! Review it, then publish." : null);
  const [copied, setCopied] = useState(false);

  const router = useRouter();
  const published = shop.status === "published";

  useEffect(() => {
    if (!justCreated) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [justCreated]);

  function update(patch: Partial<ShopDraft>) {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
  }

  function flash(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  }

  async function save(): Promise<boolean> {
    setSaving(true);
    try {
      const res = await fetch(`/api/shops/${shop.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrors(body.details ?? {});
        flash(body.error ?? "Could not save");
        return false;
      }
      setErrors({});
      // Draft shops get a fresh slug when renamed — re-render the server-side link + QR.
      if (body.slug !== shop.slug) router.refresh();
      setShop(body);
      setDirty(false);
      flash("Saved");
      return true;
    } finally {
      setSaving(false);
    }
  }

  async function setPublished(value: boolean) {
    if (dirty && !(await save())) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/shops/${shop.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: value }),
      });
      const body = await res.json();
      if (res.ok) {
        setShop(body);
        if (value) {
          setTab("share");
          flash("Your shop is live");
        } else flash("Shop unpublished");
      }
    } finally {
      setSaving(false);
    }
  }

  const errorList = Object.entries(errors);

  return (
    <main className="flex flex-1 flex-col" style={{ ["--brand" as string]: draft.theme.primary }}>
      <TopBar
        title={draft.name || "Your shop"}
        backHref="/"
        right={
          <Link href={`/admin/${shop.id}/orders`} className="btn-ghost btn-sm">
            Orders{orderCount > 0 ? ` (${orderCount})` : ""}
          </Link>
        }
      />

      <div className="flex items-center gap-2 px-4 pt-3 text-xs">
        <span
          data-testid="status-badge"
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-medium ring-1 ring-inset ${published ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-amber-200"}`}
        >
          <span aria-hidden className={`size-1.5 rounded-full ${published ? "bg-emerald-500" : "bg-amber-500"}`} />
          {published ? "Live" : "Draft"}
        </span>
        {generatedBy && (
          <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-zinc-500 ring-1 ring-zinc-200 ring-inset">
            <Sparkles aria-hidden className="size-3" />
            {generatedBy === "openai" ? "Generated with OpenAI" : "Generated offline"}
          </span>
        )}
        <Link href={`/s/${shop.slug}`} className="ml-auto inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-900" target="_blank">
          Preview
          <ExternalLink aria-hidden className="size-3.5" />
        </Link>
      </div>

      <nav className="mt-2 flex gap-4 overflow-x-auto border-b border-zinc-200 px-4" role="tablist">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px shrink-0 border-b-2 py-2.5 text-sm font-medium transition-colors ${
              tab === t ? "border-zinc-900 text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-900"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {errorList.length > 0 && (
        <div role="alert" className="mx-4 mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <p className="font-semibold">Please fix:</p>
          <ul className="mt-1 list-disc pl-4">
            {errorList.slice(0, 5).map(([k, v]) => (
              <li key={k}>
                <code>{k}</code>: {v}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex-1 px-4 pt-4 pb-32">
        {tab === "details" && <DetailsTab draft={draft} update={update} />}
        {tab === "products" && <ProductsTab draft={draft} update={update} />}
        {tab === "hours" && <HoursTab draft={draft} update={update} />}
        {tab === "payments" && <PaymentsTab draft={draft} update={update} />}
        {tab === "share" && (
          <ShareTab
            published={published}
            shopUrl={shopUrl}
            qrSvg={qrSvg}
            name={draft.name}
            tagline={draft.tagline}
            copied={copied}
            onCopy={async () => {
              await navigator.clipboard?.writeText(shopUrl).catch(() => undefined);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          />
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-zinc-200 bg-white/95 p-3 backdrop-blur">
        <div className="flex gap-2">
          <button className="btn-ghost flex-1" onClick={() => void save()} disabled={!dirty || saving} data-testid="save">
            {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
          </button>
          {published ? (
            <button className="btn-ghost flex-1" onClick={() => void setPublished(false)} disabled={saving}>
              Unpublish
            </button>
          ) : (
            <button className="btn-primary flex-1" onClick={() => void setPublished(true)} disabled={saving} data-testid="publish">
              <Rocket aria-hidden />
              Publish
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-24 z-50 mx-auto w-fit max-w-[90%] rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </main>
  );
}

type TabProps = { draft: ShopDraft; update: (patch: Partial<ShopDraft>) => void };

function DetailsTab({ draft, update }: TabProps) {
  return (
    <div className="space-y-4">
      <div>
        <label className="label" htmlFor="name">
          Shop name
        </label>
        <input id="name" className="input" value={draft.name} maxLength={60} onChange={(e) => update({ name: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="tagline">
          Tagline
        </label>
        <input
          id="tagline"
          className="input"
          value={draft.tagline}
          maxLength={120}
          onChange={(e) => update({ tagline: e.target.value })}
        />
      </div>
      <div>
        <label className="label" htmlFor="about">
          About
        </label>
        <textarea
          id="about"
          className="input min-h-24"
          value={draft.description}
          maxLength={600}
          onChange={(e) => update({ description: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="city">
            City
          </label>
          <input
            id="city"
            className="input"
            value={draft.location.city}
            onChange={(e) => update({ location: { ...draft.location, city: e.target.value } })}
          />
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">
            WhatsApp
          </label>
          <input
            id="whatsapp"
            className="input"
            placeholder="+263 77…"
            value={draft.whatsapp}
            onChange={(e) => update({ whatsapp: e.target.value })}
          />
        </div>
      </div>

      <fieldset>
        <legend className="label">Colour theme</legend>
        <div className="flex flex-wrap gap-2">
          {THEME_PRESETS.map((t) => (
            <button
              key={t.name}
              type="button"
              title={t.name}
              aria-label={`Theme ${t.name}`}
              onClick={() => update({ theme: t })}
              className={`size-9 rounded-full ring-offset-2 transition-shadow ${draft.theme.primary === t.primary ? "ring-2 ring-zinc-900" : "ring-1 ring-zinc-200"}`}
              style={{ background: `linear-gradient(135deg, ${t.primary} 60%, ${t.accent} 60%)` }}
            />
          ))}
          <label className="flex h-9 items-center gap-2 rounded-lg border border-zinc-200 px-3 text-xs font-medium">
            Custom
            <input
              type="color"
              value={draft.theme.primary}
              onChange={(e) => update({ theme: { ...draft.theme, name: "Custom", primary: e.target.value } })}
              className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="card space-y-3">
        <legend className="px-1 text-sm font-medium">Local currency</legend>
        <p className="text-xs text-zinc-500">
          Prices are stored in US dollars. Customers can toggle to your local currency at this rate.
        </p>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="label" htmlFor="ccode">
              Code
            </label>
            <input
              id="ccode"
              className="input font-mono"
              maxLength={3}
              value={draft.currency.code}
              onChange={(e) => update({ currency: { ...draft.currency, code: e.target.value.toUpperCase() } })}
            />
          </div>
          <div>
            <label className="label" htmlFor="csym">
              Symbol
            </label>
            <input
              id="csym"
              className="input"
              maxLength={4}
              value={draft.currency.symbol}
              onChange={(e) => update({ currency: { ...draft.currency, symbol: e.target.value } })}
            />
          </div>
          <div>
            <label className="label" htmlFor="crate">
              Per $1
            </label>
            <input
              id="crate"
              className="input"
              type="number"
              min={0.0001}
              step="any"
              value={draft.currency.ratePerUsd}
              onChange={(e) => update({ currency: { ...draft.currency, ratePerUsd: Number(e.target.value) } })}
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}

function ProductsTab({ draft, update }: TabProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState("");

  const byCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const c of draft.categories) map.set(c.id, []);
    for (const p of draft.products) map.get(p.categoryId)?.push(p);
    return map;
  }, [draft.categories, draft.products]);

  const setProduct = (id: string, patch: Partial<Product>) =>
    update({ products: draft.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  const addProduct = (categoryId: string) => {
    const id = uniqueId("new-item", draft.products.map((p) => p.id));
    update({
      products: [
        ...draft.products,
        { id, name: "New item", description: "", priceCents: 100, categoryId, emoji: "🛍️", unit: "each", inStock: true },
      ],
    });
    setOpenId(id);
  };

  const renameCategory = (c: Category, name: string) =>
    update({ categories: draft.categories.map((x) => (x.id === c.id ? { ...x, name } : x)) });

  const removeCategory = (c: Category) => {
    const count = byCategory.get(c.id)?.length ?? 0;
    if (draft.categories.length === 1) return;
    if (count > 0 && !confirm(`Delete "${c.name}" and its ${count} products?`)) return;
    update({
      categories: draft.categories.filter((x) => x.id !== c.id),
      products: draft.products.filter((p) => p.categoryId !== c.id),
    });
  };

  return (
    <div className="space-y-6">
      <p className="text-xs text-zinc-500">
        {draft.products.length} products · prices in USD (≈ local shown in grey). Tap an item to edit.
      </p>
      {draft.categories.map((c) => (
        <section key={c.id}>
          <div className="mb-2 flex items-center gap-2">
            <input
              aria-label="Category name"
              className="flex-1 rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold outline-none hover:border-zinc-200 focus:border-zinc-300"
              value={c.name}
              onChange={(e) => renameCategory(c, e.target.value)}
            />
            <button
              type="button"
              className="text-xs text-zinc-400 hover:text-red-600 disabled:opacity-30"
              onClick={() => removeCategory(c)}
              disabled={draft.categories.length === 1}
            >
              Delete
            </button>
          </div>
          <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
            {(byCategory.get(c.id) ?? []).map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 p-3 text-left"
                  onClick={() => setOpenId(openId === p.id ? null : p.id)}
                  aria-expanded={openId === p.id}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg text-xl" style={{ background: draft.theme.surface }}>
                    {p.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm font-medium ${p.inStock ? "" : "text-zinc-400 line-through"}`}>{p.name}</span>
                    <span className="block truncate text-xs text-zinc-500">{p.unit}</span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-medium tabular-nums">{formatAmount(p.priceCents, { code: "USD", symbol: "$", ratePerUsd: 1 })}</span>
                    <span className="block text-[11px] text-zinc-400">
                      {formatAmount(usdCentsToLocalCents(p.priceCents, draft.currency.ratePerUsd || 1), draft.currency)}
                    </span>
                  </span>
                </button>
                {openId === p.id && (
                  <div className="space-y-3 border-t border-zinc-100 bg-zinc-50/60 p-3">
                    <div className="grid grid-cols-[4rem_1fr] gap-2">
                      <input
                        aria-label="Emoji"
                        className="input text-center text-lg"
                        value={p.emoji}
                        maxLength={16}
                        onChange={(e) => setProduct(p.id, { emoji: e.target.value || "🛍️" })}
                      />
                      <input aria-label="Product name" className="input" value={p.name} onChange={(e) => setProduct(p.id, { name: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="label">Price (USD)</label>
                        <input
                          aria-label="Price in USD"
                          className="input"
                          type="number"
                          min={0}
                          step="0.05"
                          value={p.priceCents / 100}
                          onChange={(e) => setProduct(p.id, { priceCents: Math.max(0, Math.round(Number(e.target.value) * 100)) })}
                        />
                      </div>
                      <div>
                        <label className="label">Unit</label>
                        <input className="input" value={p.unit ?? ""} maxLength={24} onChange={(e) => setProduct(p.id, { unit: e.target.value })} />
                      </div>
                    </div>
                    <div>
                      <label className="label">Description</label>
                      <textarea
                        className="input min-h-16"
                        maxLength={280}
                        value={p.description}
                        onChange={(e) => setProduct(p.id, { description: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 items-end gap-2">
                      <div>
                        <label className="label">Category</label>
                        <select className="input" value={p.categoryId} onChange={(e) => setProduct(p.id, { categoryId: e.target.value })}>
                          {draft.categories.map((cc) => (
                            <option key={cc.id} value={cc.id}>
                              {cc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <label className="flex items-center gap-2 pb-2.5 text-sm">
                        <input type="checkbox" checked={p.inStock} onChange={(e) => setProduct(p.id, { inStock: e.target.checked })} />
                        In stock
                      </label>
                    </div>
                    <button
                      type="button"
                      className="text-xs font-medium text-red-600 hover:text-red-700"
                      onClick={() => update({ products: draft.products.filter((x) => x.id !== p.id) })}
                      disabled={draft.products.length === 1}
                    >
                      Remove product
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <button type="button" className="btn-ghost btn-sm mt-2" onClick={() => addProduct(c.id)}>
            + Add product
          </button>
        </section>
      ))}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const name = newCategory.trim();
          if (!name) return;
          update({ categories: [...draft.categories, { id: uniqueId(name, draft.categories.map((c) => c.id)), name }] });
          setNewCategory("");
        }}
      >
        <input className="input" placeholder="New category name" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
        <button className="btn-ghost shrink-0" type="submit">
          Add
        </button>
      </form>
    </div>
  );
}

function PaymentsTab({ draft, update }: TabProps) {
  const p = draft.payments;
  const set = (patch: Partial<ShopDraft["payments"]>) => update({ payments: { ...p, ...patch } });
  const setEco = (patch: Partial<ShopDraft["payments"]["ecocash"]>) => set({ ecocash: { ...p.ecocash, ...patch } });

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-600">
        Customers pay you directly. New orders show as <strong>Awaiting payment</strong> until you confirm them on the
        Orders page.
      </p>

      <label className="card flex items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 accent-[var(--brand)]"
          checked={p.cash}
          onChange={(e) => set({ cash: e.target.checked })}
          data-testid="payments-cash"
        />
        <span>
          <span className="flex items-center gap-1.5 text-sm font-medium"><Banknote aria-hidden className="size-4 text-zinc-500" />Cash</span>
          <span className="block text-xs text-zinc-500">Customers pay when they collect or receive the order.</span>
        </span>
      </label>

      <div className="card space-y-3">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 accent-[var(--brand)]"
            checked={p.ecocash.enabled}
            onChange={(e) => setEco({ enabled: e.target.checked })}
            data-testid="payments-ecocash"
          />
          <span>
            <span className="flex items-center gap-1.5 text-sm font-medium"><Smartphone aria-hidden className="size-4 text-zinc-500" />EcoCash</span>
            <span className="block text-xs text-zinc-500">
              Customers send money to your number and enter the confirmation code from their SMS.
            </span>
          </span>
        </label>
        {p.ecocash.enabled && (
          <div className="grid gap-3 pl-7">
            <div>
              <label className="label" htmlFor="ecocash-number">
                EcoCash number or merchant code
              </label>
              <input
                id="ecocash-number"
                className="input"
                inputMode="tel"
                placeholder="+263 77…"
                value={p.ecocash.number}
                onChange={(e) => setEco({ number: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="ecocash-name">
                Name customers will see (optional)
              </label>
              <input
                id="ecocash-name"
                className="input"
                placeholder="The name registered on EcoCash"
                value={p.ecocash.accountName}
                onChange={(e) => setEco({ accountName: e.target.value })}
              />
            </div>
          </div>
        )}
      </div>

      {!p.cash && !p.ecocash.enabled && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Turn on at least one way to pay, or customers can&apos;t order.
        </p>
      )}
    </div>
  );
}

function HoursTab({ draft, update }: TabProps) {
  const setDelivery = (id: string, patch: Partial<DeliveryOption>) =>
    update({ delivery: draft.delivery.map((d) => (d.id === id ? { ...d, ...patch } : d)) });

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-2 text-base font-semibold">Opening hours</h2>
        <ul className="divide-y divide-zinc-100 rounded-xl border border-zinc-200">
          {draft.hours.map((h, i) => (
            <li key={h.day} className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className="w-12 font-medium">{DAY_LABELS[h.day].slice(0, 3)}</span>
              <label className="flex items-center gap-1 text-xs text-zinc-500">
                <input
                  type="checkbox"
                  checked={!h.closed}
                  onChange={(e) =>
                    update({ hours: draft.hours.map((x, j) => (j === i ? { ...x, closed: !e.target.checked } : x)) })
                  }
                />
                Open
              </label>
              {!h.closed ? (
                <span className="ml-auto flex items-center gap-1">
                  <input
                    type="time"
                    aria-label={`${DAY_LABELS[h.day]} opens`}
                    className="rounded-md border border-zinc-200 bg-white px-1.5 py-1 text-xs shadow-xs"
                    value={h.open}
                    onChange={(e) => update({ hours: draft.hours.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)) })}
                  />
                  –
                  <input
                    type="time"
                    aria-label={`${DAY_LABELS[h.day]} closes`}
                    className="rounded-md border border-zinc-200 bg-white px-1.5 py-1 text-xs shadow-xs"
                    value={h.close}
                    onChange={(e) => update({ hours: draft.hours.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)) })}
                  />
                </span>
              ) : (
                <span className="ml-auto text-xs text-zinc-400">Closed</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-base font-semibold">Delivery options</h2>
        <ul className="space-y-3">
          {draft.delivery.map((d) => (
            <li key={d.id} className="card space-y-2">
              <div className="flex items-center gap-2">
                {d.kind === "pickup" ? <Store aria-hidden className="size-5 shrink-0 text-zinc-500" /> : <Bike aria-hidden className="size-5 shrink-0 text-zinc-500" />}
                <input className="input" value={d.label} onChange={(e) => setDelivery(d.id, { label: e.target.value })} aria-label="Option label" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label">Fee (USD)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step="0.25"
                    value={d.feeCents / 100}
                    onChange={(e) => setDelivery(d.id, { feeCents: Math.max(0, Math.round(Number(e.target.value) * 100)) })}
                  />
                </div>
                <div>
                  <label className="label">When</label>
                  <input className="input" value={d.eta} onChange={(e) => setDelivery(d.id, { eta: e.target.value })} />
                </div>
              </div>
              {draft.delivery.length > 1 && (
                <button
                  type="button"
                  className="text-xs font-medium text-red-600 hover:text-red-700"
                  onClick={() => update({ delivery: draft.delivery.filter((x) => x.id !== d.id) })}
                >
                  Remove option
                </button>
              )}
            </li>
          ))}
        </ul>
        {!draft.delivery.some((d) => d.kind === "delivery") && (
          <button
            type="button"
            className="btn-ghost btn-sm mt-2"
            onClick={() =>
              update({
                delivery: [
                  ...draft.delivery,
                  { id: uniqueId("delivery", draft.delivery.map((d) => d.id)), kind: "delivery", label: "Home delivery", feeCents: 200, eta: "Next day" },
                ],
              })
            }
          >
            + Offer delivery
          </button>
        )}
        {!draft.delivery.some((d) => d.kind === "pickup") && (
          <button
            type="button"
            className="btn-ghost btn-sm mt-2"
            onClick={() =>
              update({
                delivery: [
                  ...draft.delivery,
                  { id: uniqueId("pickup", draft.delivery.map((d) => d.id)), kind: "pickup", label: "Collect in store", feeCents: 0, eta: "Ready when you arrive" },
                ],
              })
            }
          >
            + Offer pickup
          </button>
        )}
      </section>
    </div>
  );
}

function ShareTab({
  published,
  shopUrl,
  qrSvg,
  name,
  tagline,
  copied,
  onCopy,
}: {
  published: boolean;
  shopUrl: string;
  qrSvg: string;
  name: string;
  tagline: string;
  copied: boolean;
  onCopy: () => void;
}) {
  const message = `🛍️ ${name} is now online! ${tagline}\nOrder here: ${shopUrl}`;
  return (
    <div className="space-y-4">
      {!published && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Your shop is still a draft. Publish it so customers can open this link.
        </p>
      )}
      <div className="card flex flex-col items-center gap-3 text-center">
        <div
          className="h-48 w-48 [&>svg]:h-full [&>svg]:w-full"
          data-testid="qr-code"
          aria-label={`QR code for ${shopUrl}`}
          role="img"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <p className="text-xs text-zinc-500">Print this QR for your counter or stall.</p>
        <a
          className="text-xs font-medium text-zinc-700 underline underline-offset-2"
          download={`${slugify(name)}-qr.svg`}
          href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`}
        >
          Download QR
        </a>
      </div>
      <div className="card space-y-2">
        <p className="text-sm font-medium">Your shop link</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 truncate rounded-lg bg-zinc-100 px-2 py-2 text-xs" data-testid="shop-url">
            {shopUrl}
          </code>
          <button type="button" className="btn-ghost btn-sm h-9" onClick={onCopy}>
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <a
        href={whatsappShareLink(message)}
        target="_blank"
        rel="noreferrer"
        className="btn w-full bg-[#25D366] text-white hover:brightness-105"
      >
        Share on WhatsApp
      </a>
      <Link href={shopUrl.replace(/^https?:\/\/[^/]+/, "")} className="btn-ghost w-full">
        Open my shop
      </Link>
    </div>
  );
}
