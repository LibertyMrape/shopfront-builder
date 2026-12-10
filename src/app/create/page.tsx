import type { Metadata } from "next";
import { TopBar } from "@/components/TopBar";
import { CreateShop } from "./CreateShop";

export const metadata: Metadata = { title: "Build your shop" };

export default function CreatePage() {
  return (
    <main className="flex flex-1 flex-col">
      <TopBar title="Build your shop" backHref="/" />
      <CreateShop />
    </main>
  );
}
