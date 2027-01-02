import { getSessionProfile, requireApprovedSession } from "@/lib/auth/guards";
import { isSuperAdminSession } from "@/lib/superadmin/session";

/**
 * Feature 026 (R11, F15): a second net under the per-page checks. It sits next to the page, inside its
 * own Suspense boundary (see the layouts), so it never holds the page or its loading skeleton back.
 * A signed-out or unapproved visitor is sent away even if a future page forgets its own guard.
 *
 * Feature 035: a super admin session passes here so Staff accounts can render. Every fleet page still
 * runs its own guard, which sends the super admin back to Staff accounts, and the database denies it all
 * fleet rows because it has no Supabase session.
 */
export async function GroupGuard() {
  if (!(await getSessionProfile()) && (await isSuperAdminSession())) return null;
  await requireApprovedSession();
  return null;
}
