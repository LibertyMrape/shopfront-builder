export { generateOrderRef, isValidOrderRef, simulateMobileMoneyPayment } from "@/lib/payment";

/** Deterministic pseudo-random sequence for reproducible tests. */
export function seq(start = 0.1, step = 0.137): () => number {
  let x = start;
  return () => {
    x = (x + step) % 1;
    return x;
  };
}
