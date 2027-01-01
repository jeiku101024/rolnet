import { describe, expect, it } from "vitest";
import { buildExpensesSheets, buildExpensesWorkbook, buildOverallSheet } from "@/lib/expenses/month-workbook";
import type { ExpenseMonthRow, ExpensesMonthPayload } from "@/lib/expenses/month-data";
import { excelSerial } from "@/lib/reports/periods";
import { sheetXml, StyleRegistry } from "@/lib/reports/xlsx";
import { readWorkbook } from "@/tests/support/xlsx-read";

const expense = (unitId: string, date: string, over: Partial<ExpenseMonthRow> = {}): ExpenseMonthRow => ({ unitId, date, category: "chain", customCategory: null, replacedDate: date, amountCentavos: 125050, notes: "", ...over });
const payload = (over: Partial<ExpensesMonthPayload> = {}): ExpensesMonthPayload => ({
  month: "2026-11", monthLabel: "November 2026", fileName: "rolnet-expenses-2026-11.xlsx",
  units: [{ id: "a", name: "ROLNET-2" }, { id: "b", name: "ROLNET-10" }, { id: "c", name: "ROLNET-11" }],
  expenses: [
    expense("a", "2026-11-03"),
    expense("a", "2026-11-09", { category: "others", customCategory: "Fuel", replacedDate: null, amountCentavos: 50000, notes: "Paid at the shop" }),
    expense("b", "2026-11-05", { category: "battery", replacedDate: "2026-10-30" }),
  ],
  ...over,
});
const sheets = (data = payload()) => [...buildExpensesSheets(data)];

describe("monthly Expenses sheets (feature 019)", () => {
  it("makes one sheet per unit in payload order, including a unit with no expenses", () => {
    expect(sheets().map((sheet) => sheet.name)).toEqual(["ROLNET-2", "ROLNET-10", "ROLNET-11"]);
  });

  it("has the title band with the unit and month and the five columns, with no Unit or receipt column", () => {
    const [first] = sheets();
    expect(first.rows[0].cells[0]?.v).toBe("ROLNET-2  ·  Expenses  ·  November 2026");
    expect(first.rows[3].cells.map((cell) => cell?.v)).toEqual(["Date", "Category", "Amount", "Last replaced", "Notes"]);
    expect(first.columns).toHaveLength(5);
  });

  it("lists expenses oldest first with the custom name for Others and N/A for last replaced", () => {
    const [first] = sheets();
    expect(first.rows[4].cells[0]).toMatchObject({ v: excelSerial("2026-11-03"), s: "dateShort" });
    expect(first.rows[4].cells[1]?.v).toBe("Chain");
    expect(first.rows[4].cells[2]).toMatchObject({ v: 1250.5, s: "amountCents" });
    expect(first.rows[4].cells[3]).toMatchObject({ v: excelSerial("2026-11-03"), s: "dateShort" });
    expect(first.rows[5].cells[1]?.v).toBe("Fuel");
    expect(first.rows[5].cells[3]?.v).toBe("N/A");
    expect(first.rows[5].cells[4]?.v).toBe("Paid at the shop");
  });

  it("ends with a total row that sums the amount", () => {
    const [first] = sheets();
    const total = first.rows.at(-1)!;
    expect(total.cells[0]?.v).toBe("Total");
    expect(total.cells[2]).toMatchObject({ v: 1750.5, f: "SUM(C5:C6)" });
  });

  it("gives a unit with no expenses the title band, a No expenses line and a total of 0", () => {
    const empty = sheets()[2];
    expect(empty.rows[0].cells[0]?.v).toBe("ROLNET-11  ·  Expenses  ·  November 2026");
    expect(empty.rows[4].cells[0]?.v).toBe("No expenses for November 2026");
    expect(empty.rows.at(-1)!.cells[2]).toMatchObject({ v: 0 });
    expect(empty.rows.at(-1)!.cells[2]?.f).toBeUndefined();
    expect(empty.merges).toContain("A5:E5");
  });

  it("follows Excel's sheet name rules: 31 characters, no forbidden characters, duplicates numbered", () => {
    const long = "A very long unit name that goes past thirty-one characters";
    const names = sheets(payload({ units: [{ id: "a", name: long }, { id: "b", name: "Bad:/\\?*[]name" }, { id: "c", name: "Dup" }, { id: "d", name: "dup" }], expenses: [] })).map((sheet) => sheet.name);
    expect(names.every((name) => name.length <= 31)).toBe(true);
    expect(names.every((name) => !/[:\\/?*[\]]/.test(name))).toBe(true);
    expect(new Set(names.map((name) => name.toLowerCase())).size).toBe(4);
    expect(names[3]).toBe("dup (2)");
  });

  it("writes a unit name or note that starts with = as text, never as a formula", async () => {
    const data = payload({ units: [{ id: "a", name: "=1+1,\"QHYRV\"" }], expenses: [expense("a", "2026-11-03", { notes: "=SUM(A1)" })] });
    const workbook = readWorkbook(await buildExpensesWorkbook(data));
    const sheet = workbook.sheets[0];
    expect(sheet.cells.get("A1")?.value).toContain("=1+1");
    expect(sheet.cells.get("A1")?.formula).toBeNull();
    expect(sheet.cells.get("E5")?.value).toBe("=SUM(A1)");
    expect(sheet.cells.get("E5")?.formula).toBeNull();
  });

  it("keeps a very long note and category in their columns, wrapped", () => {
    const [first] = sheets(payload({ expenses: [expense("a", "2026-11-03", { category: "others", customCategory: "C".repeat(40), notes: "n".repeat(300) })] }));
    expect(first.columns).toEqual([12, 26, 16, 16, 64]);
    expect(first.rows[4].cells[4]).toMatchObject({ s: "textWrap" });
    expect(first.rows[4].cells[1]).toMatchObject({ s: "textWrap" });
  });

  it("prints A4 landscape with Narrow margins, one page wide and as tall as needed, repeating the header rows", () => {
    const [first] = sheets();
    const xml = sheetXml(first, new StyleRegistry());
    expect(xml).toContain('paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"');
    expect(xml).toContain('<pageMargins left="0.25" right="0.25" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>');
    expect(first.printTitles).toBe(true);
  });

  it("builds a readable workbook with a sheet per unit", async () => {
    const workbook = readWorkbook(await buildExpensesWorkbook(payload()));
    expect(workbook.sheets.map((sheet) => sheet.name)).toEqual(["ROLNET-2", "ROLNET-10", "ROLNET-11"]);
  });
});

describe("overall All units sheet (feature 032)", () => {
  const amountsOf = (sheet: ReturnType<typeof buildOverallSheet>, title: string) => {
    const start = sheet.rows.findIndex((row) => row.cells[0]?.v === title);
    const end = sheet.rows.findIndex((row, index) => index > start && row.cells[0]?.v === "Total");
    return { rows: sheet.rows.slice(start + 1, end), total: sheet.rows[end] };
  };
  const pesos = (row: { cells: (({ v: unknown } | undefined))[] }) => Number(row.cells[2]?.v);

  it("is not added unless asked: the default sheets are the unit sheets only", () => {
    expect([...buildExpensesSheets(payload())].map((sheet) => sheet.name)).toEqual(["ROLNET-2", "ROLNET-10", "ROLNET-11"]);
    expect([...buildExpensesSheets(payload(), { overall: false })].map((sheet) => sheet.name)).toEqual(["ROLNET-2", "ROLNET-10", "ROLNET-11"]);
  });

  it("comes first when asked, followed by the unchanged unit sheets", () => {
    const names = [...buildExpensesSheets(payload(), { overall: true })].map((sheet) => sheet.name);
    expect(names).toEqual(["All units", "ROLNET-2", "ROLNET-10", "ROLNET-11"]);
  });

  it("lists every unit, including one with no expenses, and the eight categories in order", () => {
    const sheet = buildOverallSheet(payload());
    const units = amountsOf(sheet, "By unit");
    expect(units.rows.map((row) => [row.cells[0]?.v, row.cells[1]?.v, pesos(row)])).toEqual([["ROLNET-2", 2, 1750.5], ["ROLNET-10", 1, 1250.5], ["ROLNET-11", 0, 0]]);
    const categories = amountsOf(sheet, "By category");
    expect(categories.rows.map((row) => row.cells[0]?.v)).toEqual(["Change Oil", "Front Tire", "Rear Tire", "Engine Sprocket", "Chain", "Rear Sprocket", "Battery", "Others"]);
    expect(categories.rows.find((row) => row.cells[0]?.v === "Others")).toMatchObject({ cells: [{ v: "Others" }, { v: 1 }, { v: 500 }] });
  });

  it("has a grand total equal to the unit sum, the category sum and every expense, to the centavo", () => {
    const data = payload({ expenses: [...payload().expenses, expense("c", "2026-11-20", { category: "rear_tire", amountCentavos: 3333 })] });
    const sheet = buildOverallSheet(data);
    const everything = data.expenses.reduce((sum, row) => sum + row.amountCentavos, 0) / 100;
    const units = amountsOf(sheet, "By unit");
    const categories = amountsOf(sheet, "By category");
    expect(pesos(units.total)).toBe(everything);
    expect(pesos(categories.total)).toBe(everything);
    expect(units.rows.reduce((sum, row) => sum + Math.round(pesos(row) * 100), 0)).toBe(Math.round(everything * 100));
    expect(units.total.cells[2]?.f).toMatch(/^SUM\(C\d+:C\d+\)$/);
  });

  it("counts an archived unit's expenses because the payload carries that unit", () => {
    const data = payload({ units: [{ id: "a", name: "ROLNET-2" }, { id: "z", name: "ROLNET-9" }], expenses: [expense("z", "2026-11-02", { amountCentavos: 7000 })] });
    const units = amountsOf(buildOverallSheet(data), "By unit");
    expect(units.rows.map((row) => pesos(row))).toEqual([0, 70]);
  });

  it("shows zero totals and a No expenses line for an empty month, and still builds", async () => {
    const data = payload({ expenses: [] });
    const sheet = buildOverallSheet(data);
    expect(sheet.rows[3].cells[0]?.v).toBe("No expenses for November 2026");
    expect(pesos(amountsOf(sheet, "By unit").total)).toBe(0);
    expect(pesos(amountsOf(sheet, "By category").total)).toBe(0);
    const workbook = readWorkbook(await buildExpensesWorkbook(data, { overall: true }));
    expect(workbook.sheets[0].name).toBe("All units");
  });

  it("builds with no units at all, without a reversed SUM range", () => {
    const sheet = buildOverallSheet(payload({ units: [], expenses: [] }));
    expect(amountsOf(sheet, "By unit").total.cells[2]?.f).toBeUndefined();
  });

  it("writes a unit named with = as text and gives a unit called All units a different sheet name", async () => {
    const data = payload({ units: [{ id: "a", name: "=1+1" }, { id: "b", name: "All units" }], expenses: [expense("a", "2026-11-03")] });
    const workbook = readWorkbook(await buildExpensesWorkbook(data, { overall: true }));
    expect(workbook.sheets.map((sheet) => sheet.name)).toEqual(["All units", "=1+1", "All units (unit)"]);
    const unitCell = [...workbook.sheets[0].cells.values()].find((cell) => cell.value === "=1+1");
    expect(unitCell?.formula).toBeNull();
  });

  it("uses its own column widths wide enough for unit and category names", () => {
    expect(buildOverallSheet(payload()).columns[0]).toBeGreaterThanOrEqual(30);
  });
});
