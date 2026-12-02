/**
 * Feature 026 (R8, F25): true when a database error means "this idempotency key was already saved", which
 * happens when a retry arrives at the same moment as the first request. The action then re-reads the saved
 * row and returns it, so the retry looks like the original success instead of an error.
 */
export function isIdempotencyReplay(error: { code?: string; message?: string; details?: string } | null | undefined) {
  return error?.code === "23505" && /idempotency_key/.test(`${error.message ?? ""} ${error.details ?? ""}`);
}
