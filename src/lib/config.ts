/** App-wide settings read from the environment. */

/** Product name shown in the app, the browser tab and the store listings. */
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "ShopFrontier";

/**
 * Demo mode turns on the seeded example shops, their public "Owner view" links
 * and the shared demo owner key. Never enable it for real merchants.
 */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

/** Seed the example shops into an empty database (demo mode only, unless forced). */
export function shouldSeed(): boolean {
  if (process.env.SEED_ON_EMPTY === "false") return false;
  if (process.env.SEED_ON_EMPTY === "true") return true;
  return isDemoMode();
}

/** Where customers and merchants can reach the people running the app. */
export function supportEmail(): string | null {
  const email = process.env.SUPPORT_EMAIL?.trim();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
