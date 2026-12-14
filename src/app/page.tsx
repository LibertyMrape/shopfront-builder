import Link from "next/link";
import { Logo } from "@/components/TopBar";
import { getCurrentUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/config";
import { TEMPLATE_LIST } from "@/lib/generator/templates";
import { DEMO_OWNER_KEY } from "@/lib/seed-data";
import { SiteFooter } from "@/components/SiteFooter";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

const STEPS = [
  { emoji: "💬", title: "Describe your business", body: "One sentence, or answer 4 quick questions." },
  { emoji: "✨", title: "AI builds your shop", body: "Name, colours, catalogue, prices, hours and delivery." },
  { emoji: "📲", title: "Publish & share", body: "Get a link, WhatsApp message and QR code. Take orders." },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ claim?: string }> }) {
  const { claim } = await searchParams;
  const demo = isDemoMode();
  const user = await getCurrentUser();
  const shops = demo ? (await store.listShops({ publishedOnly: true })).slice(-6).reverse() : [];

  return (
    <main className="flex flex-1 flex-col">
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 px-5 pt-6 pb-10 text-white">
        <div className="flex items-center justify-between gap-3">
          <Logo className="text-white [&>span]:bg-white/15" />
          <Link
            href={user ? "/account" : "/signin"}
            className="rounded-lg border border-white/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
            data-testid="nav-account"
          >
            {user ? "My shops" : "Sign in"}
          </Link>
        </div>
        <h1 className="mt-8 text-3xl leading-tight font-extrabold tracking-tight">
          Your business online in <span className="text-amber-300">2 minutes</span>.
        </h1>
        <p className="mt-3 text-sm text-indigo-100">
          Tell us what you sell. AI builds a mobile mini-shop with products, prices, checkout and a QR code — ready
          to share on WhatsApp.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/create" className="btn bg-white text-indigo-700 shadow-lg hover:bg-indigo-50" data-testid="cta-create">
            ✨ Build my shop
          </Link>
          {demo && (
            <a href="#demo-shops" className="btn border border-white/30 text-white hover:bg-white/10">
              See examples
            </a>
          )}
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-10 -bottom-12 text-[9rem] opacity-15 select-none">
          🛍️
        </div>
      </section>

      {claim === "failed" && (
        <p className="mx-4 mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">That owner link is not valid.</p>
      )}

      <section className="px-5 py-6">
        <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">How it works</h2>
        <ol className="mt-3 space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-xl">{s.emoji}</span>
              <div>
                <p className="text-sm font-semibold">
                  {i + 1}. {s.title}
                </p>
                <p className="text-sm text-slate-500">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-5 pb-6">
        <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">Made for</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TEMPLATE_LIST.map((t) => (
            <span key={t.type} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
              {t.emoji} {t.label}
            </span>
          ))}
        </div>
      </section>

      {demo && (
      <section id="demo-shops" className="bg-slate-50 px-5 py-6">
        <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">Live demo shops</h2>
        <ul className="mt-3 space-y-3">
          {shops.map((s) => (
            <li key={s.id} className="card flex items-center gap-3 p-3">
              <span
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl"
                style={{ background: s.theme.surface }}
              >
                {s.products[0]?.emoji ?? "🛍️"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{s.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {s.location.city}, {s.location.country} · {s.products.length} items
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Link
                  href={`/s/${s.slug}`}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                  style={{ background: s.theme.primary }}
                >
                  Visit
                </Link>
                {s.ownerKey === DEMO_OWNER_KEY && (
                  <a href={`/api/shops/${s.id}/claim?key=${DEMO_OWNER_KEY}`} className="text-[11px] font-medium text-slate-500 underline">
                    Owner view
                  </a>
                )}
              </div>
            </li>
          ))}
          {shops.length === 0 && <li className="text-sm text-slate-500">No shops yet — be the first!</li>}
        </ul>
      </section>
      )}

      <SiteFooter />
    </main>
  );
}
