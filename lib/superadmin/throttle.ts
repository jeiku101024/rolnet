import "server-only";

import { headers } from "next/headers";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

// Feature 035 (research R8): failed super admin logins are counted in the database because the app keeps no
// state between requests. 5 failures per client and 20 overall, each per 15 minutes, lock sign-in for 15 minutes.
const IP_LIMIT = 5;
const GLOBAL_LIMIT = 20;
const GLOBAL_KEY = "global";

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** A hash of the client address (Cloudflare header first), so no address is stored. */
export async function clientKey() {
  const requestHeaders = await headers();
  const address = requestHeaders.get("cf-connecting-ip") ?? requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return sha256Hex(address);
}

export async function isLocked(key: string) {
  const supabase = createSupabaseServiceClient();
  for (const name of [key, GLOBAL_KEY]) {
    const { data, error } = await supabase.rpc("superadmin_throttle_status", { p_key: name });
    if (error) throw error;
    if (data === true) return true;
  }
  return false;
}

export async function recordFailure(key: string) {
  const supabase = createSupabaseServiceClient();
  const first = await supabase.rpc("superadmin_throttle_fail", { p_key: key, p_limit: IP_LIMIT });
  if (first.error) throw first.error;
  const second = await supabase.rpc("superadmin_throttle_fail", { p_key: GLOBAL_KEY, p_limit: GLOBAL_LIMIT });
  if (second.error) throw second.error;
}

export async function recordSuccess(key: string) {
  const { error } = await createSupabaseServiceClient().rpc("superadmin_throttle_reset", { p_key: key });
  if (error) throw error;
}
