"use client";

import { useEffect, useRef, useState } from "react";
import { FormField, Select } from "@/components/ui/form-field";
import { previewIsEmpty, type PreviewCell, type PreviewRow, type ReportPreview as ReportPreviewData } from "@/lib/reports/sheet-preview";
import { cn } from "@/lib/utils";

/**
 * Feature 029 (contracts/preview-ui.md): the on-screen view of a workbook. One sheet at a time, chosen from a labelled
 * select (a report for all units can have about 100 sheets), shown as a real table. Only the table area scrolls, so the
 * dialog and the page never scroll sideways at 360 px. Overdue and negative amounts keep their words and signs, so
 * meaning never depends on color alone.
 */
const rowClass: Record<PreviewRow["kind"], string> = {
  title: "bg-brand text-surface text-body font-bold",
  subtitle: "bg-brand-soft text-ink font-semibold",
  note: "text-muted italic",
  header: "text-surface font-semibold",
  data: "border-b border-rule",
  subtotal: "bg-brand-soft font-semibold",
  total: "border-y border-ink font-bold",
  "empty-line": "text-muted italic",
};

const toneClass = { normal: "", overdue: "bg-danger-soft font-semibold text-danger", negative: "text-danger", free: "bg-muted text-center font-semibold" } as const;

function Cells({ row, onJump }: { row: PreviewRow; onJump: (sheet: string) => void }) {
  const header = row.kind === "header";
  return <>{row.cells.map((cell: PreviewCell, index) => {
    if (cell.covered) return null;
    const Tag = header ? "th" : "td";
    const content = cell.linkTo
      ? <button type="button" className="text-left font-semibold underline" onClick={() => onJump(cell.linkTo!)}>{cell.text}</button>
      : cell.text;
    return <Tag key={index} {...(header ? { scope: "col" as const } : {})} colSpan={cell.span > 1 ? cell.span : undefined}
      className={cn("px-3 py-2 align-top", cell.align === "right" ? "whitespace-nowrap text-right font-data" : "min-w-24 max-w-64 break-words", row.kind === "title" || row.kind === "subtitle" || row.kind === "note" ? "max-w-none whitespace-nowrap" : "", header ? "sticky top-0 z-10 bg-brand-dark" : "", toneClass[cell.tone])}>{content}</Tag>;
  })}</>;
}

export function ReportPreview({ preview }: { preview: ReportPreviewData }) {
  const [selected, setSelected] = useState(preview.sheets[0]?.name ?? "");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const sheet = preview.sheets.find((item) => item.name === selected) ?? preview.sheets[0];
  const first = sheet?.rows[0]?.cells[0]?.text ?? preview.fileName;
  const prepared = new Date(preview.preparedAt).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });

  if (!sheet || previewIsEmpty(preview.sheets)) {
    return <div className="grid gap-3">
      <h3 ref={heading} tabIndex={-1} className="text-body font-bold outline-none">Preview</h3>
      <p role="status" className="text-body-sm">Nothing to report for these choices.</p>
    </div>;
  }

  return <div className="grid min-w-0 gap-3">
    <div className="grid gap-1">
      <h3 ref={heading} tabIndex={-1} className="text-body font-bold outline-none">Preview</h3>
      <p className="text-label text-muted">{preview.fileName} · Prepared at {prepared}</p>
    </div>
    {preview.sheets.length > 1 ? <FormField label="Sheet"><Select value={sheet.name} onChange={(event) => setSelected(event.target.value)}>
      {preview.sheets.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
    </Select></FormField> : null}
    <div role="region" aria-label={`${sheet.name} preview`} tabIndex={0} className="max-h-96 min-w-0 overflow-auto rounded-md border border-rule">
      <table className="w-full border-collapse text-body-sm">
        <caption className="sr-only">{first}</caption>
        <tbody>
          {sheet.rows.map((row, index) => <tr key={index} className={rowClass[row.kind]}><Cells row={row} onJump={setSelected} /></tr>)}
        </tbody>
      </table>
    </div>
    <p className="text-label text-muted">This shows the report&apos;s contents, not how it will print.</p>
  </div>;
}
