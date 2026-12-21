import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DownloadReportButton } from "@/components/reports/download-report-button";
import { DownloadCard } from "@/components/reports/download-card";
import { ReportPreview } from "@/components/reports/report-preview";
import { ExpensesDownloadForm } from "@/components/reports/expenses-download-form";
import { StandingsDownloadForm } from "@/components/reports/standings-download-form";
import { ReportExportForm } from "@/components/forms/report-export-form";
import { defaultPeriods } from "@/lib/reports/periods";
import { sheetsToPreview, type PreviewLoadResult, type ReportPreview as ReportPreviewData } from "@/lib/reports/sheet-preview";
import type { SheetModel } from "@/lib/reports/xlsx";
import { buildStandingsSheet } from "@/lib/sinking-fund/standings-workbook";

// Feature 029 (contracts/preview-ui.md): the preview component and the card's Preview step.

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
beforeEach(() => { vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:test", revokeObjectURL: () => undefined })); });

const sheet = (name: string, body: string, overdue = false): SheetModel => ({
  name, tabColor: "1F3864", columns: [10, 10], printTitles: true, hyperlinks: [{ ref: "A4", sheet: "Second" }], merges: ["A1:B1"],
  rows: [
    { cells: [{ v: `${name} title`, s: "title" }, { v: null, s: "title" }] },
    { cells: [{ v: "Name", s: "headFirst" }, { v: "Amount", s: "headAmount" }] },
    { cells: [{ v: body, s: "text" }, { v: 1050, s: overdue ? "overdueAmountCents" : "amountCents" }] },
    { cells: [{ v: "Go to second", s: "link" }] },
  ],
});
const preview = (names: string[] = ["First", "Second"]): ReportPreviewData => ({ fileName: "rolnet-test.xlsx", preparedAt: "2026-12-21T09:30:00.000Z", sheets: sheetsToPreview(names.map((name, index) => sheet(name, `row of ${name}`, index === 0))) });

describe("ReportPreview", () => {
  it("lists the sheets in order, shows one at a time, and uses real table headers", () => {
    render(<ReportPreview preview={preview()} />);
    const picker = screen.getByLabelText("Sheet") as HTMLSelectElement;
    expect([...picker.options].map((option) => option.value)).toEqual(["First", "Second"]);
    expect(screen.getByText("row of First")).toBeTruthy();
    expect(screen.queryByText("row of Second")).toBeNull();
    expect(screen.getAllByRole("columnheader").map((cell) => cell.getAttribute("scope"))).toEqual(["col", "col"]);
    fireEvent.change(picker, { target: { value: "Second" } });
    expect(screen.getByText("row of Second")).toBeTruthy();
    expect(screen.queryByText("row of First")).toBeNull();
  });

  it("shows the Overdue word, the prepared time, the file name and the print footnote", () => {
    render(<ReportPreview preview={preview()} />);
    expect(screen.getByText("1,050.00 Overdue")).toBeTruthy();
    expect(screen.getByText(/rolnet-test\.xlsx · Prepared at/)).toBeTruthy();
    expect(screen.getByText(/not how it will print/)).toBeTruthy();
  });

  it("jumps to the sheet a link cell points at", () => {
    render(<ReportPreview preview={preview()} />);
    fireEvent.click(screen.getByRole("button", { name: "Go to second" }));
    expect(screen.getByText("row of Second")).toBeTruthy();
  });

  it("has no picker for one sheet and says so plainly when there is nothing to report", () => {
    const { unmount } = render(<ReportPreview preview={preview(["Only"])} />);
    expect(screen.queryByLabelText("Sheet")).toBeNull();
    unmount();
    const empty: ReportPreviewData = { ...preview(["Only"]), sheets: sheetsToPreview([{ ...sheet("Only", "x"), rows: sheet("Only", "x").rows.slice(0, 2), hyperlinks: [] }]) };
    render(<ReportPreview preview={empty} />);
    expect(screen.getByText("Nothing to report for these choices.")).toBeTruthy();
  });
});

describe("DownloadCard Preview step", () => {
  const ok = (): Promise<PreviewLoadResult> => Promise.resolve({ ok: true, preview: preview() });

  it("offers Preview only when it can load one", () => {
    const { unmount } = render(<DownloadCard onDownload={async () => ({ ok: true, message: "done" })}><input aria-label="field" defaultValue="a" /></DownloadCard>);
    expect(screen.queryByRole("button", { name: "Preview" })).toBeNull();
    unmount();
    render(<DownloadCard onDownload={async () => ({ ok: true, message: "done" })} loadPreview={ok}><input aria-label="field" defaultValue="a" /></DownloadCard>);
    expect(screen.getByRole("button", { name: "Preview" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download .xlsx" })).toBeTruthy();
  });

  it("shows the preview, keeps the choices through Back, and downloads from the preview", async () => {
    const onDownload = vi.fn(async () => ({ ok: true as const, message: "Report downloaded: rolnet-test.xlsx.", keepValues: true }));
    render(<DownloadCard onDownload={onDownload} loadPreview={ok}><input aria-label="field" defaultValue="a" /></DownloadCard>);
    fireEvent.change(screen.getByLabelText("field"), { target: { value: "changed" } });
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("row of First");
    expect(screen.getByRole("button", { name: "Back" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Download .xlsx" }));
    await waitFor(() => expect(onDownload).toHaveBeenCalledTimes(1));
    await screen.findByText("Report downloaded: rolnet-test.xlsx.");
    expect(screen.getByText("row of First")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.queryByText("row of First")).toBeNull();
    expect((screen.getByLabelText("field") as HTMLInputElement).value).toBe("changed");
  });

  it("stays on the choices with the message and a Retry when the preview fails", async () => {
    const load = vi.fn<() => Promise<PreviewLoadResult>>().mockResolvedValueOnce({ ok: false, message: "The preview could not be created. Try again." }).mockImplementation(ok);
    render(<DownloadCard onDownload={async () => ({ ok: true, message: "done" })} loadPreview={load}><input aria-label="field" defaultValue="a" /></DownloadCard>);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("The preview could not be created. Try again.");
    expect(screen.getByLabelText("field")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("row of First");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("explains a thrown error in plain language", async () => {
    const load = vi.fn<() => Promise<PreviewLoadResult>>().mockRejectedValue(new TypeError("Failed to fetch"));
    render(<DownloadCard onDownload={async () => ({ ok: true, message: "done" })} loadPreview={load}><input aria-label="field" defaultValue="a" /></DownloadCard>);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("Could not reach the server. Check your connection and try again.");
  });

  it("disables both buttons while preparing and sends one request", async () => {
    let release: (result: PreviewLoadResult) => void = () => undefined;
    const load = vi.fn(() => new Promise<PreviewLoadResult>((resolve) => { release = resolve; }));
    render(<DownloadCard onDownload={async () => ({ ok: true, message: "done" })} loadPreview={load}><input aria-label="field" defaultValue="a" /></DownloadCard>);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    const busy = await screen.findByRole("button", { name: /Preparing preview/ });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Download .xlsx" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(busy);
    expect(load).toHaveBeenCalledTimes(1);
    release({ ok: true, preview: preview() });
    await screen.findByText("row of First");
  });

  it("widens the overlay only while previewing and resets on reopen", async () => {
    render(<DownloadReportButton><DownloadCard onDownload={async () => ({ ok: true, message: "done" })} loadPreview={ok}><input aria-label="field" defaultValue="a" /></DownloadCard></DownloadReportButton>);
    fireEvent.click(screen.getByRole("button", { name: "Download report" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.className).not.toContain("max-w-4xl");
    fireEvent.click(within(dialog).getByRole("button", { name: "Preview" }));
    await screen.findByText("row of First");
    await waitFor(() => expect(screen.getByRole("dialog").className).toContain("max-w-4xl"));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    await waitFor(() => expect(screen.getByRole("dialog").className).not.toContain("max-w-4xl"));
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("row of First");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Download report" }));
    expect(await screen.findByLabelText("field")).toBeTruthy();
    expect(screen.queryByText("row of First")).toBeNull();
  });
});

const now = defaultPeriods();
const years = [now.year, now.year - 1];
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("the three page cards (feature 029)", () => {
  it("remittances: previews the report from the same request the download makes, keeps selections on Back", async () => {
    const payload = { kind: "monthly", key: `${now.year}-${now.month.slice(5, 7)}`, scope: "all", fileName: "rolnet-monthly-x-all-units.xlsx", units: [{ id: "a", name: "rolnet-1" }], daily: {} };
    const fetchMock = vi.fn((input: RequestInfo | URL) => Promise.resolve(String(input).includes("/api/reports/monthly") ? json(200, payload) : json(200, { units: [] })));
    vi.stubGlobal("fetch", fetchMock);
    render(<ReportExportForm years={years} />);
    fireEvent.change(screen.getAllByRole("combobox").find((select) => (select as HTMLSelectElement).value === String(now.year))!, { target: { value: String(now.year - 1) } });
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    // The report builders load on first use, which can take longer than the default wait.
    await screen.findByText("rolnet-monthly-x-all-units.xlsx", { exact: false }, { timeout: 8000 });
    expect(fetchMock.mock.calls.map(([input]) => String(input)).filter((url) => url.includes("/api/reports/monthly"))).toHaveLength(1);
    const picker = screen.getByLabelText("Sheet") as HTMLSelectElement;
    expect([...picker.options].map((option) => option.value)).toEqual(["All units", "rolnet-1"]);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getAllByRole("combobox").some((select) => (select as HTMLSelectElement).value === String(now.year - 1))).toBe(true);
  });

  it("remittances: an incomplete choice and a refused request show the same messages as the download", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(403, { error: { code: "FORBIDDEN", message: "You cannot export reports." } })));
    render(<ReportExportForm years={years} />);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("You cannot export reports.");
    fireEvent.click(screen.getAllByRole("combobox")[0]);
  });

  it("remittances: an ended session says so in plain language", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(401, { error: { code: "UNAUTHENTICATED", message: "Sign in" } })));
    render(<ReportExportForm years={years} />);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("Your session has ended. Sign in again, then download the report.");
  });

  it("standings: previews the sheet the route returns", async () => {
    const standing = { participant_id: "a", name: "Ana Reyes", savings_centavos: 200000, loans_centavos: 100000, balance_to_pay_centavos: 105000, has_overdue: true };
    const body = { fileName: "rolnet-sinking-fund-standings-2026-10.xlsx", preparedAt: "2026-12-21T09:30:00.000Z", sheets: [buildStandingsSheet([standing], { month: "2026-10", asOf: "2026-10-31", isCurrentMonth: false })] };
    const fetchMock = vi.fn().mockResolvedValue(json(200, body));
    vi.stubGlobal("fetch", fetchMock);
    render(<StandingsDownloadForm years={years} />);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("Ana Reyes", {}, { timeout: 8000 });
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/sinking-fund\/standings\?month=\d{4}-\d{2}&view=json$/);
    expect(screen.getByText("1,050.00 Overdue")).toBeTruthy();
  });

  it("standings: a non-owner sees the refusal and stays on the choices", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(403, { error: { code: "FORBIDDEN", message: "Only the owner can download this." } })));
    render(<StandingsDownloadForm years={years} />);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("Only the owner can download this.");
    expect(screen.getByRole("button", { name: "Preview" })).toBeTruthy();
  });

  it("expenses: builds the unit sheets in the payload's order and shows an empty unit's line", async () => {
    const payload = { month: "2026-11", monthLabel: "November 2026", fileName: "rolnet-expenses-2026-11.xlsx", units: [{ id: "a", name: "ROLNET-2" }, { id: "b", name: "ROLNET-10" }], expenses: [{ unitId: "a", date: "2026-11-03", category: "others", customCategory: "Wash", replacedDate: null, amountCentavos: 15050, notes: "Rain" }] };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(200, payload)));
    render(<ExpensesDownloadForm years={years} />);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("Wash", {}, { timeout: 8000 });
    const picker = screen.getByLabelText("Sheet") as HTMLSelectElement;
    expect([...picker.options].map((option) => option.value)).toEqual(["ROLNET-2", "ROLNET-10"]);
    fireEvent.change(picker, { target: { value: "ROLNET-10" } });
    expect(screen.getByText("No expenses for November 2026")).toBeTruthy();
  });
});
