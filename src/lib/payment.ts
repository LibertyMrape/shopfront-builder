/** Order references and the random codes behind them. */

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
