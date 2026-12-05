"use client";

import { useActionState } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** `iconOnly` is for the compact-height rail: the label stays as the accessible name. */
export function LogoutButton({ iconOnly = false }: { iconOnly?: boolean }) {
  const [state, formAction, pending] = useActionState(signOut, null);

  return (
    <form action={formAction} className="grid gap-2">
      <Button
        aria-label="Logout"
        className={cn("w-full border border-rule text-danger hover:bg-danger-soft", iconOnly ? "justify-center px-0" : "justify-start")}
        disabled={pending}
        size={iconOnly ? "icon" : "default"}
        title={iconOnly ? "Logout" : undefined}
        type="submit"
        variant="ghost"
      >
        <LogOut aria-hidden="true" />
        {iconOnly ? null : <span>{pending ? "Signing out…" : "Logout"}</span>}
      </Button>
      {state && !state.ok ? <p className="text-label leading-body text-danger" role="alert">{state.message}</p> : null}
    </form>
  );
}
