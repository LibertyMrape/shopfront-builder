import Link from "next/link";
import { APP_NAME } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-100 px-5 py-6 text-xs text-zinc-500">
      <nav className="flex gap-4 font-medium text-zinc-600">
        <Link href="/privacy" className="hover:text-zinc-900">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-zinc-900">
          Terms
        </Link>
        <Link href="/support" className="hover:text-zinc-900">
          Support
        </Link>
      </nav>
      <p className="mt-3 text-zinc-400">
        © {new Date().getFullYear()} {APP_NAME}
      </p>
    </footer>
  );
}
