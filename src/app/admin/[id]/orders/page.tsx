import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { isOwner } from "@/lib/owner";
import { store } from "@/lib/store";
import { OrdersBoard } from "./OrdersBoard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shop = await store.getShop(id);
  if (!shop) notFound();
  if (!(await isOwner(shop))) redirect(`/admin/${id}`);
  const orders = await store.listOrders(id);

  return (
    <main className="flex flex-1 flex-col bg-slate-50" style={{ ["--brand" as string]: shop.theme.primary }}>
      <TopBar title={`Orders · ${shop.name}`} backHref={`/admin/${id}`} />
      <OrdersBoard shopId={shop.id} currency={shop.currency} initialOrders={orders} />
    </main>
  );
}
