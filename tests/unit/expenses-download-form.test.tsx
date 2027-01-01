import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const built = vi.hoisted(() => vi.fn(async () => new Uint8Array([1])));
vi.mock("@/lib/expenses/month-workbook", () => ({ buildExpensesWorkbook: built }));

import { ExpensesDownloadForm } from "@/components/reports/expenses-download-form";
import { defaultPeriods } from "@/lib/reports/periods";

// jsdom has no PointerEvent; Base UI's checkbox dispatches one on click.
if (typeof window.PointerEvent === "undefined") (window as unknown as { PointerEvent: typeof MouseEvent }).PointerEvent = MouseEvent;

const now = defaultPeriods();
const payload = { month: "2026-11", monthLabel: "November 2026", fileName: "rolnet-expenses-2026-11.xlsx", units: [], expenses: [] };

beforeEach(() => {
  built.mockClear();
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:test", revokeObjectURL: () => undefined }));
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Expenses download form: overall sheet option (feature 032)", () => {
  it("offers the option unchecked and downloads without it by default", async () => {
    render(<ExpensesDownloadForm years={[now.year]} />);
    const box = screen.getByRole("checkbox", { name: /Include an overall sheet for all units/ });
    expect(box.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Download .xlsx" }));
    await waitFor(() => expect(built).toHaveBeenCalled());
    expect(built).toHaveBeenCalledWith(payload, { overall: false });
  });

  it("passes overall: true once the box is checked", async () => {
    render(<ExpensesDownloadForm years={[now.year]} />);
    fireEvent.click(screen.getByRole("checkbox", { name: /Include an overall sheet for all units/ }));
    fireEvent.click(screen.getByRole("button", { name: "Download .xlsx" }));
    await waitFor(() => expect(built).toHaveBeenCalled());
    expect(built).toHaveBeenCalledWith(payload, { overall: true });
  });
});
