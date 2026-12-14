import type { Metadata } from "next";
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
      <div className="flex-1 space-y-6 px-5 py-6">
        <section>
          <p className="text-sm text-slate-500">Signed in as</p>
          <p className="font-semibold">{user.name}</p>
          <p className="text-sm text-slate-500">{user.email}</p>
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">Your shops</h2>
            <Link href="/create" className="text-sm font-semibold text-[var(--brand)]" data-testid="new-shop">
              + New shop
            </Link>
          </div>
          <ul className="mt-3 space-y-3" data-testid="my-shops">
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
                    {s.status === "published" ? "Live" : "Draft"} · {s.products.length} items
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 text-xs font-semibold">
                  <Link href={`/admin/${s.id}`} className="text-[var(--brand)]">
                    Edit
                  </Link>
                  <Link href={`/admin/${s.id}/orders`} className="text-slate-500">
                    Orders
                  </Link>
                </div>
              </li>
            ))}
            {shops.length === 0 && (
              <li className="card p-4 text-sm text-slate-500">
                No shops yet.{" "}
                <Link href="/create" className="font-semibold text-[var(--brand)]">
                  Build your first one
                </Link>
                .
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
