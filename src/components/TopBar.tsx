import Link from "next/link";
import { APP_NAME } from "@/lib/config";

export function TopBar({
  title,
  backHref,
  right,
  className = "bg-white text-slate-900 border-b border-slate-100",
}: {
  title: React.ReactNode;
  backHref?: string;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={`sticky top-0 z-30 flex h-14 items-center gap-2 px-3 ${className}`}>
      {backHref ? (
        <Link href={backHref} aria-label="Back" className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5">
          <span aria-hidden className="text-xl leading-none">
            ←
          </span>
        </Link>
      ) : (
        <span className="w-1" />
      )}
      <div className="min-w-0 flex-1 truncate text-base font-semibold">{title}</div>
      {right}
    </header>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-bold tracking-tight ${className}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--brand)] text-white shadow-sm" aria-hidden>
        🏪
      </span>
      {APP_NAME}
    </span>
  );
}
