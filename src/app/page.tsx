import Link from "next/link";
import { ArrowRight, MessageSquareText, Share2, Sparkles } from "lucide-react";
import { Logo } from "@/components/TopBar";
import { getCurrentUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/config";
import { TEMPLATE_LIST } from "@/lib/generator/templates";
import { DEMO_OWNER_KEY } from "@/lib/seed-data";
import { SiteFooter } from "@/components/SiteFooter";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: MessageSquareText, title: "Describe your business", body: "One sentence, or answer four quick questions." },
  { icon: Sparkles, title: "Get a ready-made shop", body: "Name, colours, catalogue, prices, hours and delivery." },
  { icon: Share2, title: "Share it and take orders", body: "A link, a WhatsApp message and a QR code for your counter." },
];

/** A few real items from the first template, shown as a live-looking shop in the hero. */
const PREVIEW = TEMPLATE_LIST[0];
const PREVIEW_ITEMS = PREVIEW.categories.flatMap((c) => c.products).slice(0, 3);

export default async function Home({ searchParams }: { searchParams: Promise<{ claim?: string }> }) {
  const { claim } = await searchParams;
  const demo = isDemoMode();
  const user = await getCurrentUser();
  const shops = demo ? (await store.listShops({ publishedOnly: true })).slice(-6).reverse() : [];

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex h-14 items-center justify-between px-5">
        <Logo />
        <Link href={user ? "/account" : "/signin"} className="btn-ghost btn-sm" data-testid="nav-account">
          {user ? "My shops" : "Sign in"}
        </Link>
      </header>

      <section className="px-5 pt-8 pb-10">
        <h1 className="text-[2rem] leading-[1.1] font-semibold tracking-tight text-balance">
          Put your shop online in two minutes.
        </h1>
        <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-zinc-600">
          Tell us what you sell. You get a mobile shop with products, prices, checkout and a QR code, ready to share on
          WhatsApp.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/create" className="btn-primary" data-testid="cta-create">
            Build my shop
            <ArrowRight aria-hidden />
          </Link>
          {demo && (
            <a href="#demo-shops" className="btn-ghost">
              See examples
            </a>
          )}
        </div>

        <figure className="mt-10 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50" aria-label="Example shop">
          <div className="flex items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3">
            <span className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-lg">{PREVIEW.emoji}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Fresh Corner, Harare</p>
              <p className="text-xs text-emerald-700">Open now · delivers today</p>
            </div>
          </div>
          <ul className="divide-y divide-zinc-200">
            {PREVIEW_ITEMS.map((p) => (
              <li key={p.name} className="flex items-center gap-3 px-4 py-2.5">
                <span className="text-xl" aria-hidden>
                  {p.emoji}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                <span className="text-sm font-medium tabular-nums">${p.usd.toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <figcaption className="border-t border-zinc-200 bg-white px-4 py-2.5 text-xs text-zinc-500">
            Every shop gets its own link, checkout and order list.
          </figcaption>
        </figure>
      </section>

      {claim === "failed" && (
        <p className="mx-5 mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          That owner link is not valid.
        </p>
      )}

      <section className="border-t border-zinc-100 px-5 py-8">
        <h2 className="eyebrow">How it works</h2>
        <ol className="mt-4 space-y-5">
          {STEPS.map((s) => (
            <li key={s.title} className="flex gap-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-zinc-200 text-zinc-700">
                <s.icon aria-hidden className="size-4" />
              </span>
              <div>
                <p className="text-sm font-medium">{s.title}</p>
                <p className="mt-0.5 text-sm text-zinc-500">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-zinc-100 px-5 py-8">
        <h2 className="eyebrow">Made for</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TEMPLATE_LIST.map((t) => (
            <span key={t.type} className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs text-zinc-700">
              {t.emoji} {t.label}
            </span>
          ))}
        </div>
      </section>

      {demo && (
        <section id="demo-shops" className="border-t border-zinc-100 px-5 py-8">
          <h2 className="eyebrow">Live demo shops</h2>
          <ul className="mt-3 divide-y divide-zinc-100 rounded-xl border border-zinc-200">
            {shops.map((s) => (
              <li key={s.id} className="flex items-center gap-3 p-3">
                <span
                  className="grid size-11 shrink-0 place-items-center rounded-lg text-xl"
                  style={{ background: s.theme.surface }}
                >
                  {s.products[0]?.emoji ?? "🛍️"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.name}</p>
                  <p className="truncate text-xs text-zinc-500">
                    {s.location.city}, {s.location.country} · {s.products.length} items
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Link href={`/s/${s.slug}`} className="btn-ghost btn-sm">
                    Visit
                  </Link>
                  {s.ownerKey === DEMO_OWNER_KEY && (
                    <a href={`/api/shops/${s.id}/claim?key=${DEMO_OWNER_KEY}`} className="text-[11px] text-zinc-500 underline">
                      Owner view
                    </a>
                  )}
                </div>
              </li>
            ))}
            {shops.length === 0 && <li className="p-3 text-sm text-zinc-500">No shops yet.</li>}
          </ul>
        </section>
      )}

      <SiteFooter />
    </main>
  );
}
