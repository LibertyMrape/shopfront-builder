import type { Metadata } from "next";
import { ContactLine, LegalPage } from "@/components/LegalPage";
import { APP_NAME, supportEmail } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  const email = supportEmail();
  return (
    <LegalPage title="Privacy Policy" updated="14 December 2026">
      <p>
        {APP_NAME} helps small businesses build an online shop and take orders. This page explains what information
        we collect, why, and the choices you have.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Shop owners:</strong> your name, email address and password (stored only as a secure hash), plus
          the shop details you enter, such as the shop name, products, prices, opening hours, delivery options, a
          WhatsApp number and an EcoCash number if you choose to show them.
        </li>
        <li>
          <strong>Customers placing an order:</strong> your name, phone number, delivery address if you pick
          delivery, any note you add, the items you order, and an EcoCash confirmation code if you pay that way.
        </li>
        <li>
          <strong>Technical data:</strong> a sign-in cookie that keeps owners signed in, and standard server logs
          (such as IP address and time of request) kept by our hosting provider for security.
        </li>
      </ul>
      <p>We do not use advertising trackers, and we do not sell personal information.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To run your account and show your shop to customers.</li>
        <li>To pass each order to the shop it was placed with, so the shop can confirm payment and deliver.</li>
        <li>To keep the service secure and prevent abuse.</li>
      </ul>

      <h2>Who can see it</h2>
      <p>
        An order is visible to the shop owner it was placed with. Shop details you publish are public. We use
        hosting and database providers to store data on our behalf. If you use the optional AI shop builder, the
        description you type is sent to our AI provider to draft the shop.
      </p>

      <h2>Payments</h2>
      <p>
        {APP_NAME} does not handle card or wallet details. Customers pay the shop directly, in cash or by EcoCash
        to the shop&apos;s own number, and the shop confirms the payment.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep account and shop data while the account exists. Orders are kept so the shop has a record of its
        sales. When an owner deletes their account, we delete the account, its shops and those shops&apos; orders.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>Owners can edit their details at any time and delete their account from the My shops page.</li>
        <li>
          Customers can ask the shop, or us, to correct or delete an order&apos;s details. Contact <ContactLine email={email} />.
        </li>
      </ul>

      <h2>Children</h2>
      <p>{APP_NAME} is not meant for children under 13, and we do not knowingly collect their information.</p>

      <h2>Changes and contact</h2>
      <p>
        We will update this page if our practices change. Questions? Contact <ContactLine email={email} />.
      </p>
    </LegalPage>
  );
}
