import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { APP_NAME } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} — an online shop for every small business`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "Describe your business in one sentence and get a mobile-first mini-shop with catalogue, prices, checkout, WhatsApp sharing and a QR code.",
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
};

/**
 * Every page renders inside a phone-width frame: the app is designed
 * to run as a mini-app inside a mobile super app, so the desktop view mirrors that.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-white shadow-sm ring-1 ring-zinc-200/70">{children}</div>
      </body>
    </html>
  );
}
