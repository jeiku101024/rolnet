import "server-only";

import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { failure, success, type ActionResult } from "@/lib/actions/result";
import type { CreateAccountInput } from "@/lib/superadmin/schema";

export type AccountRow = {
  user_id: string;
  display_name: string;
  role: "owner" | "staff";
  account_status: string;
  created_at: string;
  provisioned_by_super_admin: boolean;
};

/** Feature 035 (research R5): one Auth admin call; the database trigger builds the approved profile in the same insert. */
export async function createAccount(input: CreateAccountInput): Promise<ActionResult<null>> {
  const { error } = await createSupabaseServiceClient().auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { display_name: input.displayName },
    app_metadata: { provisioned_by: "super_admin", provisioned_role: input.role },
  });
  if (!error) return success(null, "Account created. Share the password with them directly.");
  const duplicate = error.code === "email_exists" || error.code === "user_already_exists" || /already (been )?registered|already exists/i.test(error.message);
  if (duplicate) return failure("DUPLICATE_EMAIL", "This email is already in use.", { email: ["This email is already in use."] });
  return failure("CREATE_FAILED", "Could not create the account. Check the details and try again.");
}

/** Every owner and staff account, newest first (the super admin has no row-level access of its own). */
export async function listAccounts(): Promise<AccountRow[]> {
  const { data, error } = await createSupabaseServiceClient()
    .from("profiles")
    .select("user_id, display_name, role, account_status, created_at, provisioned_by_super_admin")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as AccountRow[];
}
