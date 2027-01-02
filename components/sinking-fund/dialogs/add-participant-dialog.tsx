"use client";

import { useState, type FormEvent } from "react";
import { addParticipants } from "@/app/actions/sinking-fund";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ValidationSummary } from "@/components/ui/form-field";
import { Field, SearchableSelect, useSfSubmit } from "@/components/sinking-fund/form-kit";
import { DriverChips, NameRows } from "@/components/sinking-fund/dialogs/participant-entry-list";
import { batchLimitMessage, participantsAddedMessage } from "@/lib/sinking-fund/messages";
import {
  SF_BATCH_LIMIT, addAllDrivers, addDriver, addNameRow, entryForMessage, removeEntry, saveLabel, setName, toPayload, validateBatch,
  type BatchEntry,
} from "@/lib/sinking-fund/participant-batch";
import type { SfDriverOption } from "@/lib/sinking-fund/queries";
import { SavingLabel } from "@/components/forms/form-status";

/**
 * "Add participant" (feature 033): build a list of people and save them together. Drivers come from the picker as
 * chips (their name is the driver's and never editable); everyone else is typed in the name rows. Saving is all or
 * nothing, so a problem anywhere saves nobody.
 */
export function AddParticipantDialog({ drivers, open, onOpenChange }: { drivers: SfDriverOption[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [entries, setEntries] = useState<BatchEntry[]>(() => addNameRow([]));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [listError, setListError] = useState<string | undefined>();
  const [note, setNote] = useState<string | undefined>();
  const form = useSfSubmit(() => onOpenChange(false));

  const listedDrivers = new Set(entries.flatMap((entry) => entry.kind === "driver" ? [entry.driverId] : []));
  const pickable = drivers.filter((driver) => !listedDrivers.has(driver.id));
  const count = entries.filter((entry) => entry.kind === "driver" || entry.name.trim() !== "").length;

  function update(next: BatchEntry[]) {
    setEntries(next);
    setErrors({});
    setListError(undefined);
    setNote(undefined);
  }

  function chooseDriver(id: string | null) {
    const driver = drivers.find((item) => item.id === id);
    if (driver) update(addDriver(entries, driver));
  }

  function chooseAll() {
    const result = addAllDrivers(entries, drivers);
    update(result.entries);
    if (result.leftOut > 0) setNote(batchLimitMessage(result.leftOut));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateBatch(entries, drivers);
    if (check.listError || Object.keys(check.errors).length) {
      setErrors(check.errors);
      setListError(check.listError);
      return;
    }
    setErrors({});
    setListError(undefined);
    await form.submit(() => addParticipants(toPayload(check.entries)), (data) => participantsAddedMessage(data.ids.length));
  }

  // A refusal from the database names the person: show it on that row, otherwise in the summary.
  const serverMessage = form.fieldErrors.name ?? form.failure;
  const serverKey = serverMessage ? entryForMessage(entries, serverMessage) : undefined;
  const shownErrors = serverKey && serverMessage ? { ...errors, [serverKey]: serverMessage } : errors;
  const summary = listError ?? (serverMessage && !serverKey ? serverMessage : undefined);

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent title="Add participant" description="New participants start with ₱0.00 savings. Record any earlier savings as a first deposit.">
      <form noValidate className="grid gap-4" onSubmit={onSubmit}>
        <Field label="Import from drivers" htmlFor="sf-driver" hint="Optional. Pick drivers to add them, linked to their driver record.">
          <SearchableSelect id="sf-driver" label="Import from drivers" options={pickable.map((driver) => ({ id: driver.id, label: driver.full_name }))} value={null} onChange={chooseDriver} placeholder="Search drivers" />
        </Field>
        {pickable.length > 0 && entries.length < SF_BATCH_LIMIT ? <Button type="button" variant="outline" className="w-fit" onClick={chooseAll}>Add all drivers</Button> : null}
        {note ? <p role="status" className="text-body-sm text-muted">{note}</p> : null}
        <DriverChips entries={entries} errors={shownErrors} onRemove={(key) => update(removeEntry(entries, key))} />
        <NameRows entries={entries} errors={shownErrors} canAdd={entries.length < SF_BATCH_LIMIT}
          onChange={(key, name) => update(setName(entries, key, name))} onRemove={(key) => update(removeEntry(entries, key))} onAdd={() => update(addNameRow(entries))} />
        <ValidationSummary message={summary} />
        <Button type="submit" disabled={form.pending || count === 0}>{form.pending ? <SavingLabel /> : saveLabel(count)}</Button>
      </form>
    </DialogContent>
  </Dialog>;
}
