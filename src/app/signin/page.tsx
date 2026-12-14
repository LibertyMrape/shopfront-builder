import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { AuthForm } from "./AuthForm";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mode?: string }>;
}) {
  const { next, mode } = await searchParams;
  const target = safeNext(next);
  if (await getCurrentUser()) redirect(target);

  return (
    <main className="flex flex-1 flex-col">
      <TopBar title="Your account" backHref="/" />
      <AuthForm next={target} initialMode={mode === "signin" ? "signin" : "signup"} />
    </main>
  );
}
