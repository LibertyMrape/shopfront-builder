import type { Metadata } from "next";
import { Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { TopBar } from "@/components/TopBar";
import { isOwner } from "@/lib/owner";
import { store, toPublicShop } from "@/lib/store";
import { requestOrigin } from "@/lib/url";
import { Editor } from "./Editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit shop" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; source?: string }> };

export default async function AdminPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { new: isNew, source } = await searchParams;
  const shop = await store.getShop(id);
  if (!shop) notFound();
  if (!(await isOwner(shop))) return <OwnerRequired />;

  const shopUrl = `${await requestOrigin()}/s/${shop.slug}`;
  const qrSvg = await QRCode.toString(shopUrl, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#18181b", light: "#ffffff" },
  });
  const orders = await store.listOrders(shop.id);

  return (
    <Editor
      initialShop={toPublicShop(shop)}
      shopUrl={shopUrl}
      qrSvg={qrSvg}
      orderCount={orders.length}
      justCreated={isNew === "1"}
      generatedBy={source === "openai" ? "openai" : source === "offline" ? "offline" : null}
    />
  );
}

function OwnerRequired() {
  return (
    <main className="flex flex-1 flex-col">
      <TopBar title="Owner access" backHref="/" />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-zinc-100 text-zinc-500">
          <Lock aria-hidden className="size-5" />
        </span>
        <h1 className="text-lg font-semibold">This is the owner&apos;s dashboard</h1>
        <p className="text-sm text-zinc-500">Sign in with the account that owns this shop to edit it.</p>
        <Link href="/signin?mode=signin&next=/account" className="btn-primary mt-2">
          Sign in
        </Link>
        <Link href="/" className="text-sm text-zinc-500 underline">
          Go home
        </Link>
      </div>
    </main>
  );
}
