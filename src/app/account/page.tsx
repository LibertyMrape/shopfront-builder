import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { TopBar } from "@/components/TopBar";
import { getCurrentUser } from "@/lib/auth";
import { store } from "@/lib/store";
import { AccountActions } from "./AccountActions";

export const metadata: Metadata = { title: "My shops" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/account&mode=signin");
  const shops = await store.listShopsByOwner(user.id);

  return (
    <main className="flex flex-1 flex-col">
      <TopBar title="My shops" backHref="/" />
      <div className="flex-1 space-y-8 px-5 py-6">
        <section className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-700" aria-hidden>
            {user.name.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-sm text-zinc-500">{user.email}</p>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="eyebrow">Your shops</h2>
            <Link href="/create" className="btn-ghost btn-sm" data-testid="new-shop">
              <Plus aria-hidden />
              New shop
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200" data-testid="my-shops">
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
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-zinc-500">
                    <span
                      aria-hidden
                      className={`size-1.5 rounded-full ${s.status === "published" ? "bg-emerald-500" : "bg-zinc-300"}`}
                    />
                    {s.status === "published" ? "Live" : "Draft"} · {s.products.length} items
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Link href={`/admin/${s.id}/orders`} className="btn-ghost btn-sm">
                    Orders
                  </Link>
                  <Link href={`/admin/${s.id}`} className="btn-ghost btn-sm">
                    Edit
                  </Link>
                </div>
              </li>
            ))}
            {shops.length === 0 && (
              <li className="flex flex-col items-start gap-3 p-4">
                <p className="text-sm text-zinc-600">You haven&apos;t built a shop yet.</p>
                <Link href="/create" className="btn-primary btn-sm">
                  Build your first shop
                </Link>
              </li>
            )}
          </ul>
        </section>

        <AccountActions shopCount={shops.length} />
      </div>
      <SiteFooter />
    </main>
  );
}
