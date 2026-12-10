/**
 * Simulated mobile-money wallet. No real money moves — this mimics the
 * "enter your PIN to approve" step of USSD / super-app wallets so the
 * checkout flow can be demoed end to end.
 *
 * Demo rules:
 *  - any 4-digit PIN approves the payment
 *  - PIN 0000 is always declined (to demo the failure path)
 */
export const DECLINE_PIN = "0000";

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function randomCode(length: number, rand: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < length; i++) out += REF_ALPHABET[Math.floor(rand() * REF_ALPHABET.length)];
  return out;
}

/** Human-friendly order reference, e.g. "SF-7K2Q9M". */
export function generateOrderRef(rand?: () => number): string {
  return `SF-${randomCode(6, rand)}`;
}

export function isValidOrderRef(ref: string): boolean {
  return /^SF-[A-HJ-NP-Z2-9]{6}$/.test(ref);
}

export type PaymentResult =
  | { ok: true; transactionId: string }
  | { ok: false; reason: string };

export function simulateMobileMoneyPayment(input: {
  phone: string;
  pin: string;
  amountCents: number;
  rand?: () => number;
}): PaymentResult {
  if (!/^\d{4}$/.test(input.pin)) return { ok: false, reason: "PIN must be 4 digits." };
  if (input.amountCents <= 0) return { ok: false, reason: "Nothing to pay for." };
  if (input.pin === DECLINE_PIN) {
    return { ok: false, reason: "Payment declined by your wallet (demo PIN 0000). Try another PIN." };
  }
  return { ok: true, transactionId: `MM${randomCode(10, input.rand)}` };
}
