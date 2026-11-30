"use client";

import { useRef, useState } from "react";
import { demoMasterEmail, demoMasterPassword } from "@/lib/demo/mode";
import { SubmitButton } from "@/components/auth/submit-button";
import { FormField, Input, ValidationSummary } from "@/components/ui/form-field";
import { FormPanel } from "@/components/ui/form-panel";

export function DemoLoginForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  return <FormPanel className="space-y-4" onSubmit={(event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("email") === demoMasterEmail && form.get("password") === demoMasterPassword) { setError(""); setPending(true); window.location.assign("/"); }
    else { setError("Use the demo credentials shown above."); if (passwordRef.current) { passwordRef.current.value = ""; passwordRef.current.focus(); } }
  }}>
    <FormField label="Email" required><Input required name="email" type="email" /></FormField>
    <FormField label="Password" required><Input ref={passwordRef} required name="password" type="password" /></FormField>
    <SubmitButton idleLabel="Sign in" pendingLabel="Signing in…" pending={pending} />
    <ValidationSummary message={error} />
  </FormPanel>;
}
