import { SearchX } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-zinc-100 text-zinc-500">
        <SearchX aria-hidden className="size-5" />
      </span>
      <h1 className="text-lg font-semibold">We couldn&apos;t find that page</h1>
      <p className="text-sm text-zinc-500">The shop or order may have moved or never existed.</p>
      <Link href="/" className="btn-ghost mt-2">
        Go home
      </Link>
    </main>
  );
}
