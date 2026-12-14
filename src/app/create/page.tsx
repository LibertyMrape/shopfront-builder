import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { CreateShop } from "./CreateShop";

export const metadata: Metadata = { title: "Build your shop" };

export default async function CreatePage() {
  if (!(await getCurrentUser())) redirect("/signin?next=/create");
  return (
    <main className="flex flex-1 flex-col">
      <TopBar title="Build your shop" backHref="/" />
      <CreateShop />
    </main>
  );
}
