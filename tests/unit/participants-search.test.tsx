import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }), usePathname: () => "/sinking-fund" }));
vi.mock("@/components/sinking-fund/charts/charts", () => ({ MonthlyBars: () => null, SavingsDonut: () => null }));
vi.mock("@/components/sinking-fund/summary-strip", () => ({ ParticipantsSummary: () => null }));
vi.mock("@/components/sinking-fund/sinking-fund-shell", () => ({
  PrimaryActions: () => null,
  useSfActions: () => ({
    isOwner: true, addTransaction: vi.fn(), viewParticipant: vi.fn(), rename: vi.fn(), archive: vi.fn(),
    searchParams: {}, params: { q: "", psort: "savings" },
    data: { today: "2027-01-03", summary: {}, flows: [], participants: ["Ana Reyes", "Ben Cruz", "Cara Lim"].map((name, index) => ({ participant_id: `p${index}`, name, driver_id: null, has_overdue: false, savings_centavos: 100 - index, total_loans_centavos: 0, balance_to_pay_centavos: 0, last_transaction_date: null })) },
  }),
}));

import { ParticipantsView } from "@/components/sinking-fund/participants-view";

afterEach(() => { cleanup(); mocks.replace.mockReset(); window.history.replaceState(null, "", "/"); });

const cards = () => screen.queryAllByTestId("sf-participant-card").length;
const type = (value: string) => fireEvent.change(screen.getByPlaceholderText("Search participants"), { target: { value } });

describe("Participants search (feature 039)", () => {
  it("narrows the cards per keystroke, ignoring case and spaces, without navigating", () => {
    render(<ParticipantsView />);
    expect(cards()).toBe(3);
    type("  BE ");
    expect(cards()).toBe(1);
    expect(screen.getByText("Ben Cruz")).toBeTruthy();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("shows a no-match message and Clear search restores every card", () => {
    render(<ParticipantsView />);
    type("zzz");
    expect(screen.getByText("No participants match this search.")).toBeTruthy();
    fireEvent.click(screen.getByText("Clear search", { selector: "button.muted-link" }));
    expect(cards()).toBe(3);
    expect((screen.getByPlaceholderText("Search participants") as HTMLInputElement).value).toBe("");
  });

  it("keeps the typed text in the address when the sort changes", () => {
    render(<ParticipantsView />);
    type("an");
    fireEvent.change(screen.getByLabelText("Sort"), { target: { value: "name" } });
    const href = mocks.replace.mock.calls.at(-1)?.[0] as string;
    expect(href).toContain("q=an");
    expect(href).toContain("psort=name");
  });
});
