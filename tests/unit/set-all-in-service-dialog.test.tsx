import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/toast";

const mocks = vi.hoisted(() => ({ setAll: vi.fn(), refresh: vi.fn() }));
vi.mock("@/app/actions/units", () => ({ setAllUnitsInServiceFrom: mocks.setAll }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh, push: vi.fn() }) }));

import { SetAllInServiceDialog } from "@/components/units/set-all-in-service-dialog";

const withToasts = (ui: ReactNode) => render(<ToastProvider>{ui}</ToastProvider>);
const press = async (name: string) => { await act(async () => { fireEvent.click(screen.getByRole("button", { name })); }); };

beforeEach(() => { mocks.setAll.mockReset(); mocks.refresh.mockReset(); });
afterEach(cleanup);

describe("SetAllInServiceDialog (spec 038, FR-007a)", () => {
  it("previews first, lists skipped units, then applies", async () => {
    mocks.setAll
      .mockResolvedValueOnce({ ok: true, data: { changed: 3, unchanged: 1, skipped: [{ unitId: "u9", name: "ROLNET-9", earliestRecord: "2026-12-30" }] } })
      .mockResolvedValueOnce({ ok: true, data: { changed: 3, unchanged: 1, skipped: [] } });
    withToasts(<SetAllInServiceDialog />);
    await press("Set all start dates");
    fireEvent.change(screen.getByLabelText(/^In service from/), { target: { value: "2027-01-01" } });
    await press("Preview");
    expect(mocks.setAll).toHaveBeenLastCalledWith({ date: "2027-01-01", apply: false });
    expect(screen.getByRole("status")).toHaveTextContent("3 units will change, 1 already match, 1 skipped.");
    expect(screen.getByText("ROLNET-9: has a record on Dec 30, 2026")).toBeInTheDocument();
    await press("Apply to 3 units");
    expect(mocks.setAll).toHaveBeenLastCalledWith({ date: "2027-01-01", apply: true });
    expect(await screen.findByText("3 units updated")).toBeInTheDocument();
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("asks for a date before previewing and shows a refusal from the server", async () => {
    mocks.setAll.mockResolvedValue({ ok: false, code: "RULE_VIOLATION", message: "A unit can't start in the future." });
    withToasts(<SetAllInServiceDialog />);
    await press("Set all start dates");
    await press("Preview");
    expect(screen.getByText("Pick a start date.")).toBeInTheDocument();
    expect(mocks.setAll).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/^In service from/), { target: { value: "2027-01-01" } });
    await press("Preview");
    expect(await screen.findByText("A unit can't start in the future.")).toBeInTheDocument();
  });
});
