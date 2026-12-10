import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Shopfront Builder — an AI mini-shop for every small business",
    template: "%s · Shopfront Builder",
  },
  description:
    "Describe your business in one sentence and get a mobile-first mini-shop with catalogue, prices, checkout, WhatsApp sharing and a QR code.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
};

/**
 * Every page renders inside a phone-width frame: Shopfront Builder is designed
 * to run as a mini-app inside a mobile super app, so the desktop view mirrors that.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-white shadow-xl">{children}</div>
      </body>
    </html>
  );
}
