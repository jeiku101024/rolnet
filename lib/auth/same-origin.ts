import { headers } from "next/headers";

/**
 * Rejects a form post that does not come from this site. Feature 026 (R11, F16): a missing Origin header
 * is refused too, as the /api/v1 check already does. Browsers always send Origin on a POST.
 */
export async function assertSameOrigin() {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  const host = requestHeaders.get("host");
  if (!origin || !host || new URL(origin).host !== host) {
    throw new Error("Cross-origin mutation rejected");
  }
}
