import { SiteFooter } from "./SiteFooter";
import { TopBar } from "./TopBar";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col">
      <TopBar title={title} backHref="/" />
      <article className="flex-1 space-y-4 px-5 py-6 text-sm leading-relaxed text-zinc-700 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-zinc-900 [&_li]:ml-5 [&_li]:list-disc">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>
          <p className="mt-1 text-xs text-zinc-500">Last updated {updated}</p>
        </header>
        {children}
      </article>
      <SiteFooter />
    </main>
  );
}

export function ContactLine({ email }: { email: string | null }) {
  return email ? (
    <a href={`mailto:${email}`} className="font-medium text-zinc-900 underline underline-offset-2">
      {email}
    </a>
  ) : (
    <span>the contact details on our Support page</span>
  );
}
