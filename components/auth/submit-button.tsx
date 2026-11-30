"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Full-width submit button that shows a spinner and the pending label while its form is submitting. */
export function SubmitButton({ idleLabel, pendingLabel, pending: pendingOverride }: { idleLabel: string; pendingLabel: string; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingOverride ?? status.pending;
  return (
    <Button aria-busy={pending} className="w-full" disabled={pending} type="submit">
      {pending ? <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : null}
      <span>{pending ? pendingLabel : idleLabel}</span>
    </Button>
  );
}
