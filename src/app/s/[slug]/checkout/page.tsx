import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { store, toPublicShop } from "@/lib/store";
import { Checkout } from "./Checkout";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await store.getShopBySlug(slug);
  if (!shop) notFound();
  return <Checkout shop={toPublicShop(shop)} />;
}
