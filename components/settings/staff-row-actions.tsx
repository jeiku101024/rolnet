"use client";

import { useRef, useState, useTransition } from "react";
import { Check, UserMinus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SavingLabel } from "@/components/forms/form-status";
import { clientErrorMessage } from "@/components/forms/use-action-form";
import { useSaveFeedback } from "@/components/ui/save-feedback";

type Outcome = { ok: boolean; message?: string };
type Action = (userId: string) => Promise<Outcome>;
type Kind = "approve" | "reject" | "deactivate";

const busyLabel: Record<Kind, string> = { approve: "Approving…", reject: "Rejecting…", deactivate: "Deactivating…" };
const lastOwnerHint = " If this is the only owner account, it must stay approved.";

/**
 * Approve, Reject and Deactivate for one staff row (feature 030). One busy state locks every button of
 * the row, a ref drops a second press in the same tick, and the refreshed row glows through `markSaved`.
 * Buttons use aria-disabled (not disabled) so the blocked cursor shows and keyboard focus stays put.
 */
export function StaffRowActions({ userId, status, approve, reject, deactivate }: { userId: string; status: string; approve: Action; reject: Action; deactivate: Action }) {
  const [busy, setBusy] = useState<Kind | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const guard = useRef(false);
  const markSaved = useSaveFeedback();
  const actions: Record<Kind, Action> = { approve, reject, deactivate };

  function press(kind: Kind) {
    if (guard.current) return;
    guard.current = true;
    setBusy(kind);
    setNotice(null);
    startTransition(async () => {
      try {
        const outcome = await actions[kind](userId);
        if (outcome.ok) markSaved(userId);
        else setNotice((outcome.message ?? "That change was not saved. Reload the page and try again.") + (kind === "deactivate" ? lastOwnerHint : ""));
      } catch (error) {
        setNotice(clientErrorMessage(error));
      } finally {
        guard.current = false;
        setBusy(null);
      }
    });
  }

  const lock = busy ? true : undefined;
  const busyOn = (kind: Kind) => (busy === kind ? true : undefined);

  if (status !== "pending" && status !== "approved") return null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {status === "pending" ? <>
          <Button type="button" variant="success" aria-disabled={lock} aria-busy={busyOn("approve")} onClick={() => press("approve")}>{busy === "approve" ? <SavingLabel label={busyLabel.approve} /> : <><Check aria-hidden="true" />Approve</>}</Button>
          <Button type="button" variant="destructive" aria-disabled={lock} aria-busy={busyOn("reject")} onClick={() => press("reject")}>{busy === "reject" ? <SavingLabel label={busyLabel.reject} /> : <><X aria-hidden="true" />Reject</>}</Button>
        </> : <Button type="button" variant="outline" aria-disabled={lock} aria-busy={busyOn("deactivate")} onClick={() => press("deactivate")}>{busy === "deactivate" ? <SavingLabel label={busyLabel.deactivate} /> : <><UserMinus aria-hidden="true" />Deactivate</>}</Button>}
      </div>
      {notice ? <p role="alert" className="text-body-sm text-danger">{notice}</p> : null}
    </div>
  );
}
