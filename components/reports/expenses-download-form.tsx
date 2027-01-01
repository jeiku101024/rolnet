"use client";

import { useState } from "react";
import { FormField, Select } from "@/components/ui/form-field";
import { Checkbox } from "@/components/ui/checkbox";
import { DownloadCard } from "@/components/reports/download-card";
import { failureMessage, saveFile } from "@/components/reports/use-download";
import type { ExpensesMonthPayload } from "@/lib/expenses/month-data";
import { currentMonthDefaults, monthChoices } from "@/lib/reports/download-years";
import type { PreviewLoadResult } from "@/lib/reports/sheet-preview";

/**
 * Feature 019 (contracts/expenses-month.md): the monthly Expenses download. Month and Year, defaulting to the current
 * month. The server returns the month's data; the workbook is built here, in the browser, loaded on first use.
 * Feature 032: an optional checkbox (off by default) adds an "All units" sheet with totals by unit and by category.
 */
export function ExpensesDownloadForm({ years }: { years: number[] }) {
  const defaults = currentMonthDefaults();
  const [month, setMonth] = useState(defaults.month);
  const [year, setYear] = useState(defaults.year);
  const [overall, setOverall] = useState(false);
  const months = monthChoices(Number(year));
  const chosenMonth = months.some((choice) => choice.value === month) ? month : months.at(-1)!.value;

  async function loadPayload(): Promise<{ ok: true; payload: ExpensesMonthPayload } | { ok: false; message: string }> {
    const response = await fetch(`/api/expenses/month?month=${year}-${chosenMonth}`);
    if (!response.ok) return { ok: false, message: await failureMessage(response) };
    return { ok: true, payload: await response.json() as ExpensesMonthPayload };
  }

  /** The same sheets the download builds, shown on screen (feature 029). */
  async function preview(): Promise<PreviewLoadResult> {
    const loaded = await loadPayload();
    if (!loaded.ok) return loaded;
    const [{ buildExpensesSheets }, { sheetsToPreview }] = await Promise.all([import("@/lib/expenses/month-workbook"), import("@/lib/reports/sheet-preview")]);
    return { ok: true, preview: { fileName: loaded.payload.fileName, preparedAt: new Date().toISOString(), sheets: sheetsToPreview(buildExpensesSheets(loaded.payload, { overall })) } };
  }

  return <DownloadCard loadPreview={preview} onDownload={async () => {
    const loaded = await loadPayload();
    if (!loaded.ok) return loaded;
    const { payload } = loaded;
    const { buildExpensesWorkbook } = await import("@/lib/expenses/month-workbook");
    saveFile(await buildExpensesWorkbook(payload, { overall }), payload.fileName);
    return { ok: true, message: `Report downloaded: ${payload.fileName}.`, keepValues: true };
  }}>
    <div className="field-grid">
      <FormField label="Month" required><Select value={chosenMonth} onChange={(event) => setMonth(event.target.value)}>{months.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</Select></FormField>
      <FormField label="Year" required><Select value={year} onChange={(event) => setYear(event.target.value)}>{years.map((value) => <option key={value} value={value}>{value}</option>)}</Select></FormField>
    </div>
    <label className="flex min-h-11 items-center gap-3 text-sm text-ink">
      <Checkbox checked={overall} onCheckedChange={setOverall} />
      Include an overall sheet for all units
    </label>
  </DownloadCard>;
}
