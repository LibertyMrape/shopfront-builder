import Link from "next/link";
import { ArrowLeft, Store } from "lucide-react";
import { APP_NAME } from "@/lib/config";

export function TopBar({
  title,
  backHref,
  right,
  className = "bg-white/90 text-zinc-900 border-b border-zinc-200 backdrop-blur",
}: {
  title: React.ReactNode;
  backHref?: string;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={`sticky top-0 z-30 flex h-14 items-center gap-2 px-3 ${className}`}>
      {backHref ? (
        <Link href={backHref} aria-label="Back" className="grid size-9 place-items-center rounded-lg hover:bg-black/5">
          <ArrowLeft aria-hidden className="size-5" />
        </Link>
      ) : (
        <span className="w-1" />
      )}
      <div className="min-w-0 flex-1 truncate text-[15px] font-semibold tracking-tight">{title}</div>
      {right}
    </header>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight ${className}`}>
      <span className="grid size-7 place-items-center rounded-md bg-[var(--brand)] text-white" aria-hidden>
        <Store className="size-4" strokeWidth={2.25} />
      </span>
      {APP_NAME}
    </span>
  );
}
