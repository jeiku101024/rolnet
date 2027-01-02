import { fromExcelSerial } from "@/lib/reports/periods";
import { AMOUNT_FORMAT, CENTS_FORMAT, DATE_FORMAT, MONTH_FORMAT, OVERDUE_FORMAT, SHORT_DATE_FORMAT, WHOLE_FORMAT, styleDefs, type Cell, type SheetModel } from "@/lib/reports/xlsx";

// Feature 029 (data-model.md, research R1 to R4): the on-screen preview of a workbook. It reads the same SheetModel the
// .xlsx writer reads and formats each cell the way its number format shows it in Excel, so the preview and the file are
// built from one definition and cannot disagree. Pure and dependency-free: it runs in the browser, in the Worker and in Vitest.

export type PreviewRowKind = "title" | "subtitle" | "note" | "header" | "data" | "subtotal" | "total" | "empty-line";
export type PreviewTone = "normal" | "overdue" | "negative" | "free";

export interface PreviewCell {
  text: string;
  align: "left" | "center" | "right";
  tone: PreviewTone;
  /** Columns covered by a merged band that starts here. */
  span: number;
  /** The sheet an internal link in this cell jumps to. */
  linkTo?: string;
  /** False for a cell hidden under a merged band to its left. */
  covered?: boolean;
}

export interface PreviewRow {
  kind: PreviewRowKind;
  cells: PreviewCell[];
}

export interface PreviewSheet {
  name: string;
  columns: number;
  rows: PreviewRow[];
}

/** What the overlay holds: one report for one set of choices, never stored. */
export interface ReportPreview {
  fileName: string;
  /** ISO time the preview data was fetched. */
  preparedAt: string;
  sheets: PreviewSheet[];
}

export type PreviewLoadResult = { ok: true; preview: ReportPreview } | { ok: false; message: string };

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const longMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** A non-negative number with thousands separators and a fixed count of decimals, rounded half away from zero as Excel does. */
function grouped(value: number, decimals: number) {
  const scale = 10 ** decimals;
  const rounded = Math.round(Math.abs(value) * scale + 1e-7) / scale;
  const [whole, fraction] = rounded.toFixed(decimals).split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${fraction ? `.${fraction}` : ""}`;
}

function dateText(serial: number, format: string) {
  const [year, month, day] = fromExcelSerial(serial).split("-").map(Number);
  const weekday = weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  if (format === DATE_FORMAT) return `${weekday}, ${shortMonths[month - 1]} ${day}`;
  if (format === SHORT_DATE_FORMAT) return `${shortMonths[month - 1]} ${day}`;
  return longMonths[month - 1];
}

/** The display text and tone of one cell, as its number format shows it. */
export function formatCell(cell: Cell | undefined): { text: string; tone: PreviewTone } {
  if (!cell || cell.v === null) return { text: "", tone: "normal" };
  if (typeof cell.v === "string") return { text: cell.v, tone: "normal" };
  const value = cell.v;
  const format = (styleDefs[cell.s] as { numFmt?: string }).numFmt;
  if (format === DATE_FORMAT || format === SHORT_DATE_FORMAT || format === MONTH_FORMAT) return { text: dateText(value, format), tone: "normal" };
  const sign = value < 0 ? "-" : "";
  const tone: PreviewTone = value < 0 ? "negative" : "normal";
  if (format === AMOUNT_FORMAT) return value === 0 ? { text: "-", tone } : { text: `${sign}${grouped(value, 0)}`, tone };
  if (format === WHOLE_FORMAT) return { text: `${sign}${grouped(value, 0)}`, tone };
  if (format === CENTS_FORMAT) return { text: `${sign}${grouped(value, 2)}`, tone };
  if (format === OVERDUE_FORMAT) return { text: `${sign}${grouped(value, 2)} Overdue`, tone: "overdue" };
  return { text: String(value), tone };
}

function kindOf(style: string): PreviewRowKind | null {
  if (style === "title") return "title";
  if (style === "subtitle") return "subtitle";
  if (style === "note") return "note";
  if (style.startsWith("head")) return "header";
  if (style.startsWith("grand")) return "total";
  if (style.startsWith("sub")) return "subtotal";
  return null;
}

/** "A5" to { row: 4, col: 0 } (zero based). */
function refPosition(ref: string) {
  const match = /^([A-Z]+)(\d+)$/.exec(ref);
  if (!match) return null;
  let col = 0;
  for (const letter of match[1]) col = col * 26 + letter.charCodeAt(0) - 64;
  return { row: Number(match[2]) - 1, col: col - 1 };
}

function previewSheet(sheet: SheetModel): PreviewSheet {
  const columns = sheet.columns.length;
  const spans = new Map<string, number>();
  for (const merge of sheet.merges) {
    const [from, to] = merge.split(":").map(refPosition);
    if (from && to && from.row === to.row) spans.set(`${from.row}:${from.col}`, to.col - from.col + 1);
  }
  const links = new Map<string, string>();
  for (const link of sheet.hyperlinks) {
    const at = refPosition(link.ref);
    if (at) links.set(`${at.row}:${at.col}`, link.sheet);
  }

  const rows = sheet.rows.map((row, rowIndex): PreviewRow => {
    const defined = row.cells.filter((cell): cell is Cell => cell !== undefined);
    let kind: PreviewRowKind = "data";
    for (const cell of defined) {
      const found = kindOf(cell.s);
      if (found) { kind = found; break; }
    }
    if (kind === "data" && defined.length === 1 && defined[0].s === "lineLabelItalic" && defined[0].v !== null) kind = "empty-line";

    const cells: PreviewCell[] = [];
    let coveredUntil = -1;
    for (let col = 0; col < columns; col++) {
      const cell = row.cells[col];
      const { text, tone } = formatCell(cell);
      const align = cell ? ((styleDefs[cell.s] as { h?: "left" | "center" | "right" }).h ?? "left") : "left";
      const span = spans.get(`${rowIndex}:${col}`) ?? 1;
      const covered = col <= coveredUntil;
      if (span > 1) coveredUntil = col + span - 1;
      const linkTo = links.get(`${rowIndex}:${col}`);
      cells.push({ text, align, tone: cell?.s.startsWith("overdue") ? "overdue" : cell?.s === "freeMerged" ? "free" : tone, span, ...(linkTo ? { linkTo } : {}), ...(covered ? { covered: true } : {}) });
    }
    return { kind, cells };
  });
  return { name: sheet.name, columns, rows };
}

/** The preview of every sheet, in the file's order and with the file's names. */
export function sheetsToPreview(sheets: Iterable<SheetModel>): PreviewSheet[] {
  return [...sheets].map(previewSheet);
}

/** True when no sheet has a data row, an empty line or a total (an empty report). */
export function previewIsEmpty(sheets: readonly PreviewSheet[]) {
  return sheets.every((sheet) => sheet.rows.every((row) => row.kind === "title" || row.kind === "subtitle" || row.kind === "note" || row.kind === "header"));
}
