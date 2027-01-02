"use server";

import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/same-origin";
import { failure, type ActionResult } from "@/lib/actions/result";
import { demoMode } from "@/lib/demo/mode";
import { createAccount } from "@/lib/superadmin/accounts";
import { createAccountSchema, fieldErrorsFrom } from "@/lib/superadmin/schema";
import { isSuperAdminSession } from "@/lib/superadmin/session";

/** Feature 035: result plus the non-secret values to keep in the form. Never the password. */
export type CreateAccountState = (ActionResult<null> & { values?: { displayName: string; email: string; role: string } }) | null;

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function createAccountAction(_previous: CreateAccountState, formData: FormData): Promise<CreateAccountState> {
  const values = { displayName: text(formData, "displayName"), email: text(formData, "email"), role: text(formData, "role") || "staff" };
  try {
    await assertSameOrigin();
    if (demoMode || !(await isSuperAdminSession())) return failure("FORBIDDEN", "Only the super admin can add accounts.");
    const parsed = createAccountSchema.safeParse({ ...values, password: text(formData, "password") });
    if (!parsed.success) return { ...failure("INVALID_INPUT", "Check the highlighted fields and try again.", fieldErrorsFrom(parsed.error)), values };
    const result = await createAccount(parsed.data);
    if (result.ok) {
      revalidatePath("/settings/staff");
      return result;
    }
    return { ...result, values };
  } catch {
    return { ...failure("CREATE_FAILED", "Could not create the account. Check the details and try again."), values };
  }
}
