import { describe, expect, it } from "vitest";
import { isOpenAt, localDayTime, makeHours, summariseHours } from "@/lib/hours";
import { generateOrderRef, isValidOrderRef, seq, simulateMobileMoneyPayment } from "./helpers";
import { slugify, uniqueSlug } from "@/lib/slug";

describe("slugify", () => {
  it.each([
    ["Mai Rudo's Fresh Veg!", "mai-rudos-fresh-veg"],
    ["Crème & Café", "creme-and-cafe"],
    ["  --Hello   World--  ", "hello-world"],
    ["!!!", "shop"],
    ["A".repeat(80), "a".repeat(48)],
  ])("%j → %j", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it("appends a counter when taken and avoids reserved words", () => {
    const taken = new Set(["veg", "veg-2"]);
    expect(uniqueSlug("Veg", (s) => taken.has(s))).toBe("veg-3");
    expect(uniqueSlug("Admin", () => false)).toBe("admin-shop");
  });

  it("keeps suffixed slugs within the max length", () => {
    const long = "x".repeat(60);
    const slug = uniqueSlug(long, (s) => s === "x".repeat(48));
    expect(slug.length).toBeLessThanOrEqual(48);
    expect(slug.endsWith("-2")).toBe(true);
  });
});

describe("hours", () => {
  const hours = makeHours(["08:00", "17:00"], ["09:00", "13:00"], null);

  it("resolves local day and time in a timezone", () => {
    // 2026-12-10 is a Thursday; 06:30 UTC = 08:30 in Harare (UTC+2)
    expect(localDayTime(new Date("2026-12-10T06:30:00Z"), "Africa/Harare")).toEqual({ day: "thu", time: "08:30" });
  });

  it("knows when a shop is open", () => {
    expect(isOpenAt(hours, "Africa/Harare", new Date("2026-12-10T06:30:00Z"))).toBe(true);
    expect(isOpenAt(hours, "Africa/Harare", new Date("2026-12-10T05:59:00Z"))).toBe(false); // 07:59
    expect(isOpenAt(hours, "Africa/Harare", new Date("2026-12-10T15:00:00Z"))).toBe(false); // 17:00 close
    expect(isOpenAt(hours, "Africa/Harare", new Date("2026-12-13T10:00:00Z"))).toBe(false); // Sunday closed
  });

  it("falls back to UTC for invalid timezones", () => {
    expect(localDayTime(new Date("2026-12-10T06:30:00Z"), "Not/AZone")).toEqual({ day: "thu", time: "06:30" });
  });

  it("summarises the week compactly", () => {
    expect(summariseHours(hours)).toBe("Mon–Fri 08:00–17:00 · Sat 09:00–13:00 · Sun closed");
  });
});

describe("simulated mobile money", () => {
  it("approves any 4-digit PIN except the decline PIN", () => {
    const ok = simulateMobileMoneyPayment({ phone: "+263771234567", pin: "1234", amountCents: 500, rand: seq() });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.transactionId).toMatch(/^MM[A-Z2-9]{10}$/);
    const declined = simulateMobileMoneyPayment({ phone: "+263771234567", pin: "0000", amountCents: 500 });
    expect(declined).toMatchObject({ ok: false });
  });

  it("rejects malformed PINs and zero amounts", () => {
    expect(simulateMobileMoneyPayment({ phone: "x", pin: "12", amountCents: 100 }).ok).toBe(false);
    expect(simulateMobileMoneyPayment({ phone: "x", pin: "1234", amountCents: 0 }).ok).toBe(false);
  });

  it("generates readable, valid order references", () => {
    const ref = generateOrderRef(seq());
    expect(isValidOrderRef(ref)).toBe(true);
    expect(ref).toMatch(/^SF-[A-Z2-9]{6}$/);
    expect(isValidOrderRef("SF-ABC10O")).toBe(false);
    for (let i = 0; i < 200; i++) expect(isValidOrderRef(generateOrderRef())).toBe(true);
  });
});
