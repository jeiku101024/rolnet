"use client";

import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-field";
import { FieldError } from "@/components/sinking-fund/form-kit";
import type { BatchEntry } from "@/lib/sinking-fund/participant-batch";

type Entry = BatchEntry;

/** The drivers picked so far, each a removable chip. A chip never has a name box: the name comes from the driver. */
export function DriverChips({ entries, errors, onRemove }: { entries: Entry[]; errors: Record<string, string>; onRemove: (key: string) => void }) {
  const drivers = entries.filter((entry) => entry.kind === "driver");
  if (drivers.length === 0) return null;
  const flagged = drivers.filter((entry) => errors[entry.key]);
  return <div className="grid gap-2">
    <ul aria-label="Drivers to add" className="flex flex-wrap gap-2">
      {drivers.map((entry) => <li key={entry.key} className={`inline-flex items-center rounded-full border bg-canvas pl-3 text-body-sm font-semibold text-ink ${errors[entry.key] ? "border-danger" : "border-rule"}`}>
        <span className="max-w-52 truncate">{entry.name}</span>
        <button type="button" aria-label={`Remove ${entry.name}`} className="touch-target inline-flex items-center px-2 text-muted hover:text-ink" onClick={() => onRemove(entry.key)}><X aria-hidden="true" size={14} /></button>
      </li>)}
    </ul>
    {flagged.map((entry) => <FieldError key={entry.key} message={errors[entry.key]} />)}
  </div>;
}

/** Typed names for people who are not drivers, one row each, plus "Add another name". */
export function NameRows({ entries, errors, canAdd, onChange, onRemove, onAdd }: {
  entries: Entry[]; errors: Record<string, string>; canAdd: boolean;
  onChange: (key: string, name: string) => void; onRemove: (key: string) => void; onAdd: () => void;
}) {
  const rows = entries.filter((entry) => entry.kind === "name");
  return <div className="grid gap-2">
    <p className="text-sm font-medium text-ink" id="sf-names-label">Other names (not drivers)</p>
    {rows.map((entry, index) => {
      const error = errors[entry.key];
      const inputId = `sf-name-${entry.key}`;
      return <div key={entry.key} className="grid gap-1">
        <div className="flex items-center gap-2">
          <Input id={inputId} aria-label={`Name ${index + 1}`} value={entry.name} onChange={(event) => onChange(entry.key, event.target.value)} autoComplete="off" maxLength={120}
            aria-invalid={error ? true : undefined} aria-describedby={error ? `${inputId}-error` : undefined} />
          <Button type="button" variant="ghost" size="icon" aria-label={`Remove name ${index + 1}`} onClick={() => onRemove(entry.key)}><X aria-hidden="true" size={16} /></Button>
        </div>
        <FieldError id={`${inputId}-error`} message={error} />
      </div>;
    })}
    <Button type="button" variant="outline" className="w-fit" disabled={!canAdd} onClick={onAdd}><Plus aria-hidden="true" size={16} />Add another name</Button>
  </div>;
}
