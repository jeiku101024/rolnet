import { describe, expect, it } from "vitest";
import { buildUnitExpenseSheet } from "@/lib/expenses/month-workbook";
import { buildReportSheets } from "@/lib/reports/build-report";
import { formatCell, previewIsEmpty, sheetsToPreview, type PreviewSheet } from "@/lib/reports/sheet-preview";
import type { SheetModel } from "@/lib/reports/xlsx";
import { distributionTotals, sortDistributionRows } from "@/lib/sinking-fund/aggregate";
import { buildDistributionSheet } from "@/lib/sinking-fund/distribution-workbook";
import { buildStandingsSheet } from "@/lib/sinking-fund/standings-workbook";
import type { SfDistribution, SfDistributionRow, SfStandingRow } from "@/lib/sinking-fund/types";
import { excelSerial } from "@/lib/reports/periods";

// Feature 029 (data-model.md, research R3/R4): the preview reads the same sheet models as the .xlsx writer. The expected
// strings below are written by hand from the file's number formats (not produced by the converter), so these tests can
// fail when the converter and the file disagree. SC-001.

const texts = (sheet: PreviewSheet) => sheet.rows.map((row) => row.cells.filter((cell) => !cell.covered).map((cell) => cell.text));
const kinds = (sheet: PreviewSheet) => sheet.rows.map((row) => row.kind);

describe("formatCell: what each number format shows", () => {
  it("shows centavo amounts with two decimals and grouping, and zero as 0.00", () => {
    expect(formatCell({ v: 1234567.8, s: "amountCents" })).toEqual({ text: "1,234,567.80", tone: "normal" });
    expect(formatCell({ v: 0, s: "amountCents" }).text).toBe("0.00");
  });

  it("shows whole-peso amounts without decimals, zero as a dash only where the file does", () => {
    expect(formatCell({ v: 300.5, s: "amount" }).text).toBe("301");
    expect(formatCell({ v: 0, s: "amount" }).text).toBe("-");
    expect(formatCell({ v: 0, s: "amountWhole" }).text).toBe("0");
    expect(formatCell({ v: 12500, s: "amountWhole" }).text).toBe("12,500");
  });

  it("marks negatives and the Overdue word", () => {
    expect(formatCell({ v: -40, s: "amount" })).toEqual({ text: "-40", tone: "negative" });
    expect(formatCell({ v: 1050, s: "overdueAmountCents" })).toEqual({ text: "1,050.00 Overdue", tone: "overdue" });
  });

  it("shows dates and months the way the file's date formats do", () => {
    expect(formatCell({ v: excelSerial("2026-10-26"), s: "date" }).text).toBe("Mon, Oct 26");
    expect(formatCell({ v: excelSerial("2026-11-03"), s: "dateShort" }).text).toBe("Nov 3");
    expect(formatCell({ v: excelSerial("2026-03-01"), s: "month" }).text).toBe("March");
  });

  it("shows text as is and nothing for an empty cell", () => {
    expect(formatCell({ v: "=SUM(A1)", s: "text" }).text).toBe("=SUM(A1)");
    expect(formatCell({ v: null, s: "text" }).text).toBe("");
    expect(formatCell(undefined).text).toBe("");
  });
});

describe("sheetsToPreview: structure", () => {
  const model: SheetModel = {
    name: "Test", tabColor: "1F3864", columns: [10, 10, 10], printTitles: true, hyperlinks: [{ ref: "A4", sheet: "Other" }], merges: ["A1:C1"],
    rows: [
      { cells: [{ v: "Title", s: "title" }, { v: null, s: "title" }, { v: null, s: "title" }] },
      { cells: [{ v: "A", s: "headFirst" }, { v: "B", s: "headText" }, { v: "C", s: "headAmount" }] },
      { cells: [{ v: "x", s: "text" }, undefined, { v: 5, s: "amount" }] },
      { cells: [{ v: "Other", s: "link" }] },
      { cells: [{ v: "Total", s: "grandLabel" }, { v: null, s: "grandLabel" }, { v: 5, s: "grandAmount" }] },
      { cells: [{ v: "No expenses", s: "lineLabelItalic" }] },
    ],
  };

  it("keeps the sheet name, classifies rows, merges bands, aligns and links", () => {
    const [sheet] = sheetsToPreview([model]);
    expect(sheet.name).toBe("Test");
    expect(kinds(sheet)).toEqual(["title", "header", "data", "data", "total", "empty-line"]);
    expect(sheet.rows[0].cells.map((cell) => [cell.span, Boolean(cell.covered)])).toEqual([[3, false], [1, true], [1, true]]);
    expect(sheet.rows[2].cells.map((cell) => cell.align)).toEqual(["left", "left", "right"]);
    expect(sheet.rows[3].cells[0].linkTo).toBe("Other");
    expect(texts(sheet)[2]).toEqual(["x", "", "5"]);
  });

  it("detects an empty report", () => {
    const [sheet] = sheetsToPreview([{ ...model, rows: model.rows.slice(0, 2), hyperlinks: [] }]);
    expect(previewIsEmpty([sheet])).toBe(true);
    expect(previewIsEmpty(sheetsToPreview([model]))).toBe(false);
  });
});

describe("preview matches the file's cells (SC-001, hand-written expectations)", () => {
  it("remittances: weekly, all units, summary first with its link and the unit sheet's figures", () => {
    const units = [{ id: "a", name: "rolnet-1" }];
    const daily = new Map([["a", { remittances: [{ date: "2026-10-26", rentalCentavos: 18000, allowanceCentavos: 4000, driverName: "Juan" }, { date: "2026-10-28", rentalCentavos: 30050, allowanceCentavos: 4000, driverName: "Pedro" }], expensesByDate: new Map([["2026-10-30", 12000]]) }]]);
    const sheets = sheetsToPreview(buildReportSheets({ kind: "weekly", key: "2026-10-26", units, daily, withSummary: true }));
    expect(sheets.map((sheet) => sheet.name)).toEqual(["All units", "rolnet-1"]);
    const summary = texts(sheets[0]);
    expect(summary[0]).toEqual(["Week of Oct 26 – Nov 1, 2026"]);
    expect(summary).toContainEqual(["Unit", "Rental", "Deposit", "Allowance", "Expenses", "Net"]);
    expect(summary).toContainEqual(["rolnet-1", "481", "401", "80", "120", "-40"]);
    expect(summary).toContainEqual(["ALL UNITS", "481", "401", "80", "120", "-40"]);
    expect(sheets[0].rows.flatMap((row) => row.cells).find((cell) => cell.text === "rolnet-1")?.linkTo).toBe("rolnet-1");
    const unit = texts(sheets[1]);
    expect(unit).toContainEqual(["Mon, Oct 26", "Juan", "180", "140", "40"]);
    expect(unit).toContainEqual(["Tue, Oct 27", "", "", "", ""]);
    expect(unit).toContainEqual(["Wed, Oct 28", "Pedro", "301", "261", "40"]);
    expect(unit).toContainEqual(["Week Subtotal  ·  Oct 26–Nov 1", "", "481", "401", "80"]);
    expect(unit).toContainEqual(["Net:", "", "-40", "", ""]);
    expect(sheets[1].rows.find((row) => row.cells[0].text === "Net:")!.cells[2].tone).toBe("negative");
  });

  it("standings: ranks, ties, the Overdue word, no rank without savings, and the totals row", () => {
    const row = (name: string, savings: number, loans = 0, balance = 0, overdue = false): SfStandingRow => ({ participant_id: name, name, savings_centavos: savings, loans_centavos: loans, balance_to_pay_centavos: balance, has_overdue: overdue });
    const [sheet] = sheetsToPreview([buildStandingsSheet([row("Cy", 50000), row("Ana", 200000, 100000, 105000, true), row("Bo", 200000), row("Zed", 0)], { month: "2026-10", asOf: "2026-10-31", isCurrentMonth: false })]);
    const table = texts(sheet);
    expect(table[0][0]).toBe("Sinking fund standings  ·  October 2026");
    expect(table).toContainEqual(["Rank", "Participant", "Total savings", "Total loans", "Unpaid balance"]);
    expect(table).toContainEqual(["1", "Ana", "2,000.00", "1,000.00", "1,050.00 Overdue"]);
    expect(table).toContainEqual(["1", "Bo", "2,000.00", "0.00", "0.00"]);
    expect(table).toContainEqual(["", "Zed", "0.00", "0.00", "0.00"]);
    expect(table.at(-1)).toEqual(["Total", "", "4,500.00", "1,000.00", "1,050.00"]);
    expect(sheet.rows.find((r) => r.cells[1].text === "Ana")!.cells[4].tone).toBe("overdue");
    expect(sheet.rows.find((r) => r.cells[1].text === "Bo")!.cells[4].tone).toBe("normal");
  });

  it("expenses: an empty unit shows the No expenses line and 0.00; a unit with expenses shows N/A for Others", () => {
    const empty = sheetsToPreview([buildUnitExpenseSheet("ROLNET-2", "ROLNET-2", [], "November 2026")])[0];
    expect(texts(empty)).toContainEqual(["No expenses for November 2026"]);
    expect(kinds(empty)).toContain("empty-line");
    expect(texts(empty).at(-1)).toEqual(["Total", "", "0.00", "", ""]);
    const full = sheetsToPreview([buildUnitExpenseSheet("ROLNET-1", "ROLNET-1", [
      { unitId: "a", date: "2026-11-03", category: "others", customCategory: "Wash", replacedDate: null, amountCentavos: 15050, notes: "Rain" },
      { unitId: "a", date: "2026-11-09", category: "change_oil", customCategory: null, replacedDate: "2026-11-09", amountCentavos: 20000, notes: "" },
    ], "November 2026")])[0];
    const table = texts(full);
    expect(table).toContainEqual(["Nov 3", "Wash", "150.50", "N/A", "Rain"]);
    expect(table).toContainEqual(["Nov 9", "Change Oil", "200.00", "Nov 9", ""]);
    expect(table.at(-1)).toEqual(["Total", "", "350.50", "", ""]);
  });

  it("distribution: Not recorded, whole-peso versus centavo shares, totals, and the voided title", () => {
    const distribution = (over: Partial<SfDistribution> = {}): SfDistribution => ({ id: "d1", dist_date: "2026-12-31", year: 2026, available_before_centavos: 30000, per_participant_centavos: null, participant_count: 3, share_count: 3, total_distributed_centavos: 30000, remainder_centavos: 0, notes: null, voided_at: null, void_reason: null, updated_at: "2026-12-31T00:00:00Z", ...over });
    const person = (name: string, ended: number | null, share: number): SfDistributionRow => ({ participant_id: name, participant_name: name, savings_before_centavos: null, share_centavos: share, ended_total_centavos: ended });
    const rows = sortDistributionRows([person("Zed", 90000, 500), person("Ana", 50000, 1250), person("Old", null, 700)]);
    const detail = (over?: Partial<SfDistribution>) => ({ distribution: distribution(over), rows, totals: distributionTotals(rows) });
    const [sheet] = sheetsToPreview([buildDistributionSheet(detail())]);
    const table = texts(sheet);
    expect(table[0][0]).toBe("Sinking fund distribution 2026");
    expect(table).toContainEqual(["Rank", "Participant", "Ended total savings", "Distributed share"]);
    expect(table).toContainEqual(["1", "Zed", "900.00", "5"]);
    expect(table).toContainEqual(["2", "Ana", "500.00", "12.50"]);
    expect(table).toContainEqual(["3", "Old", "Not recorded", "7"]);
    expect(sheetsToPreview([buildDistributionSheet(detail({ voided_at: "2026-12-31T00:00:00Z" }))])[0].rows[0].cells[0].text).toContain("(VOIDED)");
  });
});

describe("Free day in the preview (feature 034)", () => {
  it("shows one centered free cell spanning Rental to Allowance", async () => {
    const { monthlyUnitSheet } = await import("@/lib/reports/report-layout");
    const { sheet } = monthlyUnitSheet("u", "u", { remittances: [{ date: "2026-10-01", rentalCentavos: 0, allowanceCentavos: 0, driverName: "Ana" }], expensesByDate: new Map() }, "2026-10");
    const row = sheetsToPreview([sheet])[0].rows[4];
    expect(row.cells[2]).toMatchObject({ text: "FREE", span: 3, align: "center", tone: "free" });
    expect(row.cells[3].covered).toBe(true);
    expect(row.cells[4].covered).toBe(true);
  });
});
