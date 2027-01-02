"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertSameOrigin } from "@/lib/auth/same-origin";
import { failure, success, type ActionResult } from "@/lib/actions/result";
import { demoMode, demoMasterEmail, demoMasterPassword } from "@/lib/demo/mode";
import { refuseInDemo } from "@/lib/demo/guard";
import { requirePermission } from "@/lib/auth/guards";
import { run } from "@/lib/actions/run";
import type { ProfileStatus } from "@/types/database";
import { getSuperAdminConfig, isReservedUsername, type SuperAdminConfig } from "@/lib/superadmin/config";
import { verifyPassword } from "@/lib/superadmin/password";
import { clearSuperAdminSession, startSuperAdminSession } from "@/lib/superadmin/session";
import { clientKey, isLocked, recordFailure, recordSuccess } from "@/lib/superadmin/throttle";

const credentialsSchema = z.object({ email: z.string().email(), password: z.string().min(6) });
const registrationSchema = credentialsSchema.extend({ displayName: z.string().trim().min(1).max(120) });

const unapprovedMessages: Record<Exclude<ProfileStatus, "approved">, string> = {
  pending: "Your account is waiting for owner approval.",
  rejected: "Your registration was not approved. Contact the fleet owner.",
  deactivated: "Your account has been deactivated. Contact the fleet owner.",
};

const signInFailed = () => failure("AUTH_FAILED", "Email or password is incorrect.");

/** Feature 035: the reserved super admin signs in here; no Supabase account is involved. */
async function signInSuperAdmin(config: SuperAdminConfig, password: string): Promise<ActionResult<null>> {
  const key = await clientKey();
  if (await isLocked(key)) return signInFailed();
  if (!(await verifyPassword(password, config.passwordHash))) {
    await recordFailure(key);
    return signInFailed();
  }
  await recordSuccess(key);
  await startSuperAdminSession();
  return success(null);
}

export async function signIn(formData: FormData): Promise<ActionResult<null>> {
  try {
    await assertSameOrigin();
    const identifier = String(formData.get("email") ?? "");
    const superAdmin = getSuperAdminConfig();
    if (superAdmin && isReservedUsername(identifier, superAdmin)) {
      try { return await signInSuperAdmin(superAdmin, String(formData.get("password") ?? "")); } catch { return signInFailed(); }
    }
    // Anything that is not an email gets the same answer as a wrong password, so nothing marks the reserved name (FR-003).
    if (!z.email().safeParse(identifier.trim()).success) return signInFailed();
    const input = credentialsSchema.parse({ email: identifier.trim(), password: formData.get("password") });
    if (demoMode) return input.email === demoMasterEmail && input.password === demoMasterPassword ? success(null) : failure("AUTH_FAILED", "Use the local demo owner credentials.");
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword(input);
    if (error) return failure("AUTH_FAILED", "Email or password is incorrect.");
    const { data: profile } = await supabase.from("profiles").select("account_status").eq("user_id", data.user.id).maybeSingle();
    const status: ProfileStatus = profile?.account_status ?? "pending";
    if (status !== "approved") {
      await supabase.auth.signOut();
      return failure(status, unapprovedMessages[status]);
    }
    return success(null);
  } catch {
    return failure("INVALID_INPUT", "Enter a valid email and password.");
  }
}

export async function registerStaff(formData: FormData): Promise<ActionResult<null>> {
  try {
    await assertSameOrigin();
    const input = registrationSchema.parse({
      email: formData.get("email"),
      password: formData.get("password"),
      displayName: formData.get("displayName"),
    });
    if (demoMode) return success(null, "Demo mode uses the master owner account; staff registration is disabled.");
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { display_name: input.displayName } },
    });
    if (error) return failure("REGISTRATION_FAILED", "We could not create this account. Check the details and try again.");
    return success(null, "Registration received. An owner must approve your account before you can use the app.");
  } catch {
    return failure("INVALID_INPUT", "Enter a name, valid email, and password with at least 6 characters.");
  }
}

export async function signOut(_previousState: ActionResult<null> | null = null): Promise<ActionResult<null>> {
  try {
    await assertSameOrigin();
    await clearSuperAdminSession();
    if (!demoMode) {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.signOut();
      const expiredSession = error && (
        error.code === "session_not_found" ||
        /session (missing|not found)/i.test(error.message)
      );
      if (error && !expiredSession) {
        return failure("SIGN_OUT_FAILED", "We could not log you out. Your session may still be active. Try again.");
      }
    }
  } catch {
    return failure("SIGN_OUT_FAILED", "We could not log you out. Your session may still be active. Try again.");
  }
  redirect("/login");
}

// Feature 026 (R11, F14): the owner check is made here as well as in the database, the id must be a UUID,
// and a database refusal comes back as a plain message the staff page shows.
const staffUserIdSchema = z.uuid();

async function staffChange(fallback: string, change: (supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) => PromiseLike<{ error: unknown }>) {
  return run(fallback, async () => {
    refuseInDemo();
    await requirePermission("manage_users");
    const supabase = await createSupabaseServerClient();
    const { error } = await change(supabase);
    if (error) throw error;
    revalidatePath("/settings/staff");
    return null;
  });
}

export async function approveStaff(userId: string) {
  return staffChange("Could not approve this account. Reload the page and try again.", (supabase) =>
    supabase.rpc("approve_staff_registration", { p_user_id: staffUserIdSchema.parse(userId) }));
}

export async function rejectStaff(userId: string, reason?: string) {
  return staffChange("Could not reject this registration. Reload the page and try again.", (supabase) =>
    supabase.rpc("reject_staff_registration", { p_user_id: staffUserIdSchema.parse(userId), p_reason: reason }));
}

export async function setStaffStatus(userId: string, status: "approved" | "deactivated") {
  return staffChange("Could not change this account. Reload the page and try again.", (supabase) =>
    supabase.rpc("set_staff_account_status", { p_user_id: staffUserIdSchema.parse(userId), p_status: z.enum(["approved", "deactivated"]).parse(status) }));
}
