import Link from "next/link";
import { APP_NAME } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-auto px-5 py-6 text-center text-xs text-slate-400">
      <nav className="flex justify-center gap-4 font-medium text-slate-500">
        <Link href="/privacy" className="hover:underline">
          Privacy
        </Link>
        <Link href="/terms" className="hover:underline">
          Terms
        </Link>
        <Link href="/support" className="hover:underline">
          Support
        </Link>
      </nav>
      <p className="mt-2">
        © {new Date().getFullYear()} {APP_NAME}
      </p>
    </footer>
  );
}
