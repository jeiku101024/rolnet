import { describe, expect, it, vi } from "vitest";
import { pbkdf2Sync, randomBytes } from "node:crypto";

vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));

import { timingSafeEqualText, verifyPassword } from "@/lib/superadmin/password";
import { createSessionValue, SUPER_ADMIN_SESSION_MS, verifySessionValue } from "@/lib/superadmin/session";

function hashFor(password: string, iterations = 1000) {
  const salt = randomBytes(16);
  return `pbkdf2-sha256$${iterations}$${salt.toString("base64")}$${pbkdf2Sync(password, salt, iterations, 32, "sha256").toString("base64")}`;
}

describe("super admin password check", () => {
  it("accepts the right password and rejects a wrong one", async () => {
    const stored = hashFor("correct horse");
    expect(await verifyPassword("correct horse", stored)).toBe(true);
    expect(await verifyPassword("correct horsE", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("never matches a malformed stored value", async () => {
    for (const stored of ["", "plain", "pbkdf2-sha256$abc$x$y", "bcrypt$10$a$b", "pbkdf2-sha256$1000$$"]) expect(await verifyPassword("x", stored)).toBe(false);
  });

  it("compares text without caring about position of the difference", () => {
    expect(timingSafeEqualText("abc", "abc")).toBe(true);
    expect(timingSafeEqualText("abc", "abd")).toBe(false);
    expect(timingSafeEqualText("abc", "abcd")).toBe(false);
  });
});

describe("super admin session cookie", () => {
  const secret = "test-secret-value";
  const now = 1_800_000_000_000;

  it("accepts a fresh signed value", async () => {
    expect(await verifySessionValue(await createSessionValue(secret, now), secret, now + 1000)).toBe(true);
  });

  it("rejects a tampered signature, a changed expiry, another secret, an expired value and nothing", async () => {
    const value = await createSessionValue(secret, now);
    const [expires, signature] = value.split(".");
    expect(await verifySessionValue(`${expires}.${signature.slice(0, -1)}0`, secret, now)).toBe(false);
    expect(await verifySessionValue(`${Number(expires) + 1}.${signature}`, secret, now)).toBe(false);
    expect(await verifySessionValue(value, "other-secret", now)).toBe(false);
    expect(await verifySessionValue(value, secret, now + SUPER_ADMIN_SESSION_MS + 1)).toBe(false);
    expect(await verifySessionValue(undefined, secret, now)).toBe(false);
    expect(await verifySessionValue("garbage", secret, now)).toBe(false);
  });
});
