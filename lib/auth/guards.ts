import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isApproved, type Permission } from "@/lib/permissions/roles";
import type { AppRole, ProfileStatus } from "@/types/database";
import { demoMode } from "@/lib/demo/mode";
import { isSuperAdminSession } from "@/lib/superadmin/session";

export interface SessionProfile {
  userId: string;
  displayName: string;
  role: AppRole;
  accountStatus: ProfileStatus;
}

const readSessionProfile = async (): Promise<SessionProfile | null> => {
  // Demo mode reads no cookies; connection() keeps it on the same request-time path as real sessions.
  if (demoMode) { await connection(); return { userId: "demo-owner", displayName: "Demo Owner", role: "owner", accountStatus: "approved" }; }
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("user_id, display_name, role, account_status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return null;
  return {
    userId: profile.user_id,
    displayName: profile.display_name,
    role: profile.role,
    accountStatus: profile.account_status,
  };
};

export const getSessionProfile = cache(readSessionProfile);

export async function requireApprovedSession() {
  const profile = await getSessionProfile();
  // Feature 035: the super admin has no profile and may only manage accounts.
  if (!profile && (await isSuperAdminSession())) redirect("/settings/staff");
  if (!profile) redirect("/login");
  if (!isApproved(profile.accountStatus)) redirect(`/login?error=${profile.accountStatus}`);
  return profile;
}

export async function requirePermission(permission: Permission) {
  const profile = await requireApprovedSession();
  const { hasPermission } = await import("@/lib/permissions/roles");
  if (!hasPermission(profile.role, permission)) redirect("/forbidden");
  return profile;
}
