import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { APP_NAME, supportEmail } from "@/lib/config";

export const metadata: Metadata = { title: "Support" };

const FAQ = [
  {
    q: "How do I build a shop?",
    a: "Create an account, tap Build my shop and describe what you sell. You can edit everything before you publish.",
  },
  {
    q: "How do customers pay?",
    a: "Customers pay you directly, in cash or by EcoCash to the number you set under Payments. New orders show as Awaiting payment until you confirm them.",
  },
  {
    q: "A customer says they paid by EcoCash. How do I check?",
    a: "Match the confirmation code on the order with the EcoCash SMS on your phone, then tap Confirm payment.",
  },
  {
    q: "How do I delete my account?",
    a: "Open My shops, scroll down and tap Delete my account. This removes your shops and their orders.",
  },
];

export default function SupportPage() {
  const email = supportEmail();
  return (
    <LegalPage title="Support" updated="14 December 2026">
      <p>Need help with {APP_NAME}? Start with the answers below.</p>

      {FAQ.map((item) => (
        <div key={item.q}>
          <h2>{item.q}</h2>
          <p>{item.a}</p>
        </div>
      ))}

      <h2>Contact us</h2>
      {email ? (
        <p>
          Email{" "}
          <a href={`mailto:${email}`} className="font-semibold text-[var(--brand)] underline" data-testid="support-email">
            {email}
          </a>{" "}
          and we&apos;ll get back to you.
        </p>
      ) : (
        <p>Our support inbox is being set up. Please check back soon.</p>
      )}

      <p>
        See also our{" "}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="underline">
          Terms of Use
        </Link>
        .
      </p>
    </LegalPage>
  );
}
