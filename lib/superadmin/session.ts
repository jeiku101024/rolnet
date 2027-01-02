import "server-only";

import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { getSuperAdminConfig } from "@/lib/superadmin/config";
import { timingSafeEqualText } from "@/lib/superadmin/password";

// Feature 035 (research R3, R4): a stateless signed cookie, "<expires at ms>.<hex HMAC-SHA256>". It lives 7 days.
export const SUPER_ADMIN_COOKIE = "rolnet_sa";
export const SUPER_ADMIN_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const encoder = new TextEncoder();

async function sign(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function createSessionValue(secret: string, now = Date.now()) {
  const expires = String(now + SUPER_ADMIN_SESSION_MS);
  return `${expires}.${await sign(expires, secret)}`;
}

/** True only for an unexpired value whose signature matches. */
export async function verifySessionValue(value: string | undefined, secret: string, now = Date.now()) {
  if (!value) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature || !/^\d+$/.test(expires) || Number(expires) <= now) return false;
  return timingSafeEqualText(signature, await sign(expires, secret));
}

export async function startSuperAdminSession() {
  const config = getSuperAdminConfig();
  if (!config) throw new Error("The super admin is not configured.");
  const requestHeaders = await headers();
  const secure = requestHeaders.get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";
  (await cookies()).set(SUPER_ADMIN_COOKIE, await createSessionValue(config.sessionSecret), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SUPER_ADMIN_SESSION_MS / 1000,
  });
}

export async function isSuperAdminSession() {
  const config = getSuperAdminConfig();
  if (!config) return false;
  // Checking expiry reads the clock, which Cache Components only allows at request time.
  await connection();
  const value = (await cookies()).get(SUPER_ADMIN_COOKIE)?.value;
  return verifySessionValue(value, config.sessionSecret);
}

export async function clearSuperAdminSession() {
  (await cookies()).delete(SUPER_ADMIN_COOKIE);
}
