"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { setAllUnitsInServiceFrom } from "@/app/actions/units";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { FormField, Input, ValidationSummary } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";
import { clientErrorMessage } from "@/components/forms/use-action-form";
import { SavingLabel } from "@/components/forms/form-status";
import { fleetToday, formatMediumDate } from "@/lib/dates/fleet-date";

type Preview = { changed: number; unchanged: number; skipped: { unitId: string; name: string; earliestRecord: string }[] };

const plural = (count: number) => `${count} ${count === 1 ? "unit" : "units"}`;

/**
 * Spec 038, FR-007a: the owner's one-time "Set all start dates". Step 1 previews what would change and
 * which units are skipped (they already have a record before the date); step 2 applies it.
 */
export function SetAllInServiceDialog() {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [preview, setPreview] = useState<Preview | undefined>();
  const [failure, setFailure] = useState<string | undefined>();
  const [pending, setPending] = useState(false);

  function reset() { setDate(""); setPreview(undefined); setFailure(undefined); }

  async function run(apply: boolean) {
    if (pending) return;
    if (!date) { setFailure("Pick a start date."); return; }
    setPending(true);
    setFailure(undefined);
    try {
      const result = await setAllUnitsInServiceFrom({ date, apply });
      if (!result.ok) { setFailure(result.message); return; }
      if (!apply) { setPreview(result.data); return; }
      setOpen(false);
      toast(`${plural(result.data.changed)} updated`);
      router.refresh();
    } catch (reason) {
      setFailure(clientErrorMessage(reason));
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(false);
  }

  return <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (next) reset(); }}>
    <DialogTrigger render={<Button type="button" variant="outline">Set all start dates</Button>} />
    <DialogContent title="Set all start dates">
      <form noValidate className="grid gap-4" onSubmit={submit}>
        <p className="text-body-sm text-muted">Every active unit will show on the daily views from this date. Units that already have a record before it are skipped.</p>
        <FormField label="In service from" required>
          <Input type="date" name="date" value={date} max={fleetToday()} onChange={(event) => { setDate(event.target.value); setPreview(undefined); setFailure(undefined); }} />
        </FormField>
        {preview ? <div role="status" className="grid gap-2 rounded-md border border-rule bg-surface p-3 text-body-sm">
          <p className="font-semibold text-ink">{plural(preview.changed)} will change, {preview.unchanged} already match, {preview.skipped.length} skipped.</p>
          {preview.skipped.length ? <ul className="grid gap-1 text-muted">
            {preview.skipped.map((unit) => <li key={unit.unitId}>{unit.name}: has a record on {formatMediumDate(unit.earliestRecord)}</li>)}
          </ul> : null}
        </div> : null}
        <ValidationSummary message={failure} />
        <div className="grid gap-2 sm:flex sm:flex-wrap">
          {preview
            ? <Button type="button" disabled={pending || preview.changed === 0} onClick={() => void run(true)}>{pending ? <SavingLabel /> : `Apply to ${plural(preview.changed)}`}</Button>
            : <Button type="submit" disabled={pending}>{pending ? <SavingLabel /> : "Preview"}</Button>}
          <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
