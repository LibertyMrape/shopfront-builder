import type { Metadata } from "next";
import { ContactLine, LegalPage } from "@/components/LegalPage";
import { APP_NAME, supportEmail } from "@/lib/config";

export const metadata: Metadata = { title: "Terms of Use" };

export default function TermsPage() {
  const email = supportEmail();
  return (
    <LegalPage title="Terms of Use" updated="14 December 2026">
      <p>
        These terms cover your use of {APP_NAME}. By creating an account or placing an order you agree to them.
      </p>

      <h2>For shop owners</h2>
      <ul>
        <li>You are responsible for your shop: the products, prices, descriptions and photos you publish.</li>
        <li>Only sell items that are legal where you trade, and that you have the right to sell.</li>
        <li>You are responsible for confirming payments, fulfilling orders, refunds and customer service.</li>
        <li>Keep your password private. You are responsible for activity on your account.</li>
        <li>Shop details drafted by the AI builder are suggestions; check them before you publish.</li>
      </ul>

      <h2>For customers</h2>
      <p>
        Each order is an agreement between you and the shop, not with {APP_NAME}. Payment goes directly to the
        shop. For questions about an order, contact the shop first.
      </p>

      <h2>What we may do</h2>
      <p>
        We may remove shops or content that break these terms or the law, and suspend accounts used for fraud or
        abuse. We may change or stop features, and will update these terms when we do.
      </p>

      <h2>No warranty</h2>
      <p>
        {APP_NAME} is provided as it is. To the extent the law allows, we are not liable for losses arising from
        orders between shops and customers, or from the service being unavailable.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <ContactLine email={email} />.
      </p>
    </LegalPage>
  );
}
