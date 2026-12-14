import { describe, expect, it } from "vitest";
import { allowAttempt, hashPassword, hashToken, safeNext, verifyPassword } from "@/lib/auth";
import { signInSchema, signUpSchema } from "@/lib/schema";

describe("passwords", () => {
  it("hashes with a random salt and verifies only the right password", async () => {
    const a = await hashPassword("correct horse");
    const b = await hashPassword("correct horse");
    expect(a).not.toBe(b);
    expect(a.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct horse", a)).toBe(true);
    expect(await verifyPassword("wrong horse", a)).toBe(false);
    expect(await verifyPassword("correct horse", "garbage")).toBe(false);
  });
});

describe("sessions and redirects", () => {
  it("stores only a hash of the session token", () => {
    expect(hashToken("abc")).not.toContain("abc");
    expect(hashToken("abc")).toBe(hashToken("abc"));
  });

  it("only follows same-site paths after sign-in", () => {
    expect(safeNext("/create")).toBe("/create");
    expect(safeNext("//evil.example")).toBe("/account");
    expect(safeNext("https://evil.example")).toBe("/account");
    expect(safeNext("/\\evil.example")).toBe("/account");
    expect(safeNext(undefined)).toBe("/account");
  });

  it("limits repeated attempts per key", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(allowAttempt(key, 3)).toBe(true);
    expect(allowAttempt(key, 3)).toBe(false);
  });
});

describe("account schemas", () => {
  it("normalises emails and requires 8-character passwords", () => {
    expect(signUpSchema.parse({ name: "Rudo", email: " Rudo@Example.COM ", password: "12345678" }).email).toBe(
      "rudo@example.com",
    );
    expect(signUpSchema.safeParse({ name: "Rudo", email: "rudo@example.com", password: "short" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "not-an-email", password: "x" }).success).toBe(false);
  });
});
