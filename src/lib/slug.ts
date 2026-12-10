const MAX_SLUG = 48;

/** Turn a shop name into a URL-safe slug: "Mai Tendai's Fresh Veg!" → "mai-tendais-fresh-veg". */
export function slugify(input: string): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG)
    .replace(/-+$/g, "");
  return slug || "shop";
}

/** Reserved paths that must never be used as a shop slug. */
const RESERVED = new Set(["admin", "api", "create", "new", "s", "static", "_next"]);

/** Find a free slug by appending -2, -3… when the base is taken. */
export function uniqueSlug(name: string, isTaken: (slug: string) => boolean): string {
  let base = slugify(name);
  if (RESERVED.has(base)) base = `${base}-shop`;
  if (!isTaken(base)) return base;
  for (let n = 2; n < 10_000; n++) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, MAX_SLUG - suffix.length).replace(/-+$/g, "")}${suffix}`;
    if (!isTaken(candidate)) return candidate;
  }
  throw new Error("Could not allocate a unique slug");
}
