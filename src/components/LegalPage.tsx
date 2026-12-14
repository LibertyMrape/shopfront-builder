import { SiteFooter } from "./SiteFooter";
import { TopBar } from "./TopBar";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col">
      <TopBar title={title} backHref="/" />
      <article className="flex-1 space-y-4 px-5 py-6 text-sm leading-relaxed text-slate-700 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc">
        <p className="text-xs text-slate-500">Last updated {updated}</p>
        {children}
      </article>
      <SiteFooter />
    </main>
  );
}

export function ContactLine({ email }: { email: string | null }) {
  return email ? (
    <a href={`mailto:${email}`} className="font-semibold text-[var(--brand)] underline">
      {email}
    </a>
  ) : (
    <span>the contact details on our Support page</span>
  );
}
