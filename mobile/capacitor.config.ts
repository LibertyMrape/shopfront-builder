import type { CapacitorConfig } from "@capacitor/cli";

/**
 * ShopFrontier store app.
 *
 * The app loads the live website (APP_URL) inside a native shell, so every
 * web deploy updates the app without a store release. `www/` is only the
 * offline screen shown when the phone has no connection.
 *
 * appId is permanent once the app is uploaded to either store.
 */
const APP_URL = process.env.APP_URL ?? "https://shopfront-builder.vercel.app";

const config: CapacitorConfig = {
  appId: process.env.APP_ID ?? "app.shopfrontier",
  appName: "ShopFrontier",
  webDir: "www",
  server: {
    url: APP_URL,
    errorPath: "offline.html",
    // Only the app's own site loads inside the app; WhatsApp, mail and other
    // links open in the phone's own apps.
    allowNavigation: [new URL(APP_URL).host],
  },
  android: {
    allowMixedContent: false,
  },
  ios: {
    contentInset: "automatic",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: "#ffffff",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#4f46e5",
      overlaysWebView: false,
    },
  },
};

export default config;
