"use client";

import { useActionState, useEffect, useRef } from "react";
import { createAccountAction } from "@/app/actions/super-admin";
import { SubmitButton } from "@/components/auth/submit-button";
import { Feedback } from "@/components/ui/feedback";
import { FormField, Input, Select, ValidationSummary } from "@/components/ui/form-field";
import { FormPanel } from "@/components/ui/form-panel";

/** Feature 035: the super admin's Add account form. One column, so it fits a 360 px phone. */
export function AddAccountForm() {
  const [state, formAction] = useActionState(createAccountAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const failed = state && !state.ok ? state : null;
  const created = state?.ok === true;
  const fieldErrors = failed?.fieldErrors ?? {};

  // After a successful save the form is emptied so the next account starts clean.
  useEffect(() => { if (created) formRef.current?.reset(); }, [created, state]);

  return (
    <FormPanel action={formAction} className="space-y-4" ref={formRef} aria-label="Add account">
      <div><h2 className="text-section-title font-semibold">Add account</h2><p className="mt-1 text-body-sm text-muted">Create an owner or staff account that can sign in right away. Share the password with them directly.</p></div>
      {created ? <Feedback type="success" message={state.message ?? "Account created."} /> : null}
      <ValidationSummary message={failed && !failed.fieldErrors ? failed.message : undefined} />
      <FormField label="Full name" required>
        <Input required name="displayName" autoComplete="off" maxLength={120} defaultValue={failed?.values?.displayName ?? ""} aria-invalid={Boolean(fieldErrors.displayName)} />
        {fieldErrors.displayName ? <span role="alert" className="text-body-sm text-danger">{fieldErrors.displayName[0]}</span> : null}
      </FormField>
      <FormField label="Email" required hint="They sign in with this email.">
        <Input required name="email" type="email" inputMode="email" autoCapitalize="none" autoComplete="off" defaultValue={failed?.values?.email ?? ""} aria-invalid={Boolean(fieldErrors.email)} />
        {fieldErrors.email ? <span role="alert" className="text-body-sm text-danger">{fieldErrors.email[0]}</span> : null}
      </FormField>
      <FormField label="Initial password" required hint="At least 8 characters.">
        <Input required name="password" type="password" autoComplete="new-password" minLength={8} aria-invalid={Boolean(fieldErrors.password)} />
        {fieldErrors.password ? <span role="alert" className="text-body-sm text-danger">{fieldErrors.password[0]}</span> : null}
      </FormField>
      <FormField label="Role" required>
        <Select name="role" defaultValue={failed?.values?.role ?? "staff"}>
          <option value="staff">Staff</option>
          <option value="owner">Owner</option>
        </Select>
        {fieldErrors.role ? <span role="alert" className="text-body-sm text-danger">{fieldErrors.role[0]}</span> : null}
      </FormField>
      <SubmitButton idleLabel="Add account" pendingLabel="Adding…" />
    </FormPanel>
  );
}
