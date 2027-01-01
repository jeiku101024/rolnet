import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { dueFor, isFree } from "@/lib/remittances/daily-board";
import { dailyRemittanceSchema, remittanceSchema } from "@/lib/validation/remittances";
import { dispositionLabels } from "@/lib/pagination/search-specs";
import { remittanceTotals } from "@/lib/remittances/totals";
import { BalanceBadge } from "@/components/remittances/balance-badge";
import { demoRemittances } from "@/lib/demo/mode";

afterEach(cleanup);

const uuid = "00000000-0000-4000-8000-000000000001";

describe("Free disposition (feature 031)", () => {
  it("has a rental of 0 and leaves the other rentals alone", () => {
    expect(dueFor("free")).toBe(0);
    expect(dueFor("returned")).toBe(18000);
    expect(dueFor("overnight_overtime")).toBe(30000);
    expect(isFree("free")).toBe(true);
    expect(isFree("returned")).toBe(false);
  });

  it("is accepted by the validation schemas and unknown values are not", () => {
    const base = { unitId: uuid, driverId: uuid, serviceDate: "2026-11-01" };
    expect(remittanceSchema.safeParse({ ...base, disposition: "free", idempotencyKey: uuid }).success).toBe(true);
    expect(remittanceSchema.safeParse({ ...base, disposition: "holiday", idempotencyKey: uuid }).success).toBe(false);
    expect(dailyRemittanceSchema.safeParse({ ...base, disposition: "free", paymentCentavos: 0, remittanceKey: uuid, paymentKey: uuid }).success).toBe(true);
    expect(dailyRemittanceSchema.safeParse({ ...base, disposition: "holiday", remittanceKey: uuid, paymentKey: uuid }).success).toBe(false);
  });

  it("is labelled Free in lists, filters and the dashboard", () => {
    expect(dispositionLabels.free).toBe("Free");
  });

  it("owes nothing: a 0 rental with no payments has a 0 balance", () => {
    expect(remittanceTotals(0, [])).toEqual({ paid: 0, balance: 0 });
  });

  it("shows the Free tag instead of Paid or Owes", () => {
    render(<BalanceBadge balance={0} free />);
    expect(screen.getByText("Free")).toHaveClass("bg-ok-soft", "text-ok");
    expect(screen.queryByText("Paid")).not.toBeInTheDocument();
    cleanup();
    render(<BalanceBadge balance={8000} />);
    expect(screen.getByText("Owes ₱80.00")).toBeInTheDocument();
  });

  it("includes a Free day in the demo data with nothing due, allowed or paid", () => {
    const free = demoRemittances.filter((r) => r.disposition === "free");
    expect(free).toHaveLength(1);
    expect(free[0]).toMatchObject({ amount_due_centavos: 0, allowance_centavos: 0, deposit_centavos: 0, remittance_payments: [] });
    expect(remittanceTotals(free[0].amount_due_centavos, free[0].remittance_payments).balance).toBe(0);
  });
});
