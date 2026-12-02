import { requireApprovedSession } from "@/lib/auth/guards";

/**
 * Feature 026 (R11, F15): a second net under the per-page checks. It sits next to the page, inside its
 * own Suspense boundary (see the layouts), so it never holds the page or its loading skeleton back.
 * A signed-out or unapproved visitor is sent away even if a future page forgets its own guard.
 */
export async function GroupGuard() {
  await requireApprovedSession();
  return null;
}
