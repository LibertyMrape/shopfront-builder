import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isOpenAt, summariseHours } from "@/lib/hours";
import { isOwner } from "@/lib/owner";
import { store, toPublicShop } from "@/lib/store";
import { Storefront } from "./Storefront";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const shop = await store.getShopBySlug(slug);
  if (!shop) return { title: "Shop not found" };
  return { title: shop.name, description: shop.tagline, openGraph: { title: shop.name, description: shop.tagline } };
}

export default async function ShopPage({ params }: Props) {
  const { slug } = await params;
  const shop = await store.getShopBySlug(slug);
  if (!shop) notFound();
  const owner = await isOwner(shop);

  if (shop.status !== "published" && !owner) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <span className="text-5xl">🚧</span>
        <h1 className="text-lg font-semibold">{shop.name} is opening soon</h1>
        <p className="text-sm text-zinc-500">This shop hasn&apos;t been published yet. Check back shortly!</p>
        <Link href="/" className="btn-ghost mt-2">
          Shopfront Builder home
        </Link>
      </main>
    );
  }

  return (
    <Storefront
      shop={toPublicShop(shop)}
      isOpen={isOpenAt(shop.hours, shop.location.timezone)}
      hoursSummary={summariseHours(shop.hours)}
      preview={shop.status !== "published"}
      adminHref={owner ? `/admin/${shop.id}` : null}
    />
  );
}
