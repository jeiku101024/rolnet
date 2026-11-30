import { describe, expect, it } from "vitest";
import { allowedInterestRange, defaultInterestPart, isLoanStep, loanAmountDue, loanDueDate, loanInterest, loanState, proportionalShares, splitPayment } from "@/lib/sinking-fund/rules";
import { deposit, loan, loanWithdrawal, payment, peso } from "../support/sf-fixtures";

describe("loan terms", () => {
  it("charges 5% as a whole-peso interest", () => {
    expect(loanInterest(peso(2000))).toBe(peso(100));
    expect(loanAmountDue(peso(2000))).toBe(peso(2100));
    expect(loanInterest(peso(100))).toBe(peso(5));
  });

  it("accepts only positive steps of ₱100", () => {
    expect(isLoanStep(peso(100))).toBe(true);
    expect(isLoanStep(peso(300))).toBe(true);
    expect(isLoanStep(peso(150))).toBe(false);
    expect(isLoanStep(0)).toBe(false);
    expect(isLoanStep(peso(0.5))).toBe(false);
  });

  it.each([
    ["2026-11-03", "2026-12-03"],
    ["2026-01-31", "2026-02-28"],
    ["2028-01-31", "2028-02-29"],
    ["2026-12-15", "2027-01-15"],
    ["2026-03-31", "2026-04-30"],
  ])("due date for a loan on %s is %s", (date, due) => expect(loanDueDate(date)).toBe(due));
});

describe("allowed interest range and default prefill", () => {
  it("allows 0 to ₱100 on the first ₱500 payment of a fresh ₱2,100 loan, with ₱2,000 principal", () => {
    expect(allowedInterestRange(peso(500), peso(100), peso(2000))).toEqual({ min: 0, max: peso(100) });
  });

  it("forces interest once the principal is nearly repaid", () => {
    // Unpaid principal ₱300, unpaid interest ₱100, payment ₱400: the whole interest is due.
    expect(allowedInterestRange(peso(400), peso(100), peso(300))).toEqual({ min: peso(100), max: peso(100) });
  });

  it("caps the interest part at the payment amount", () => {
    expect(allowedInterestRange(peso(50), peso(100), peso(2000))).toEqual({ min: 0, max: peso(50) });
  });

  it("prefills the largest part for 'first' and the smallest for 'last'", () => {
    const range = { min: 0, max: peso(100) };
    expect(defaultInterestPart("first", range)).toBe(peso(100));
    expect(defaultInterestPart("last", range)).toBe(0);
  });

  it("splits a payment", () => expect(splitPayment(peso(500), peso(100))).toEqual({ interest: peso(100), principal: peso(400) }));
});

describe("distribution shares (whole pesos, exact total)", () => {
  const person = (id: string, pesos: number, name = id) => ({ id, name, savingsCentavos: peso(pesos) });
  const shareList = (result: ReturnType<typeof proportionalShares>) => [...result.shares.values()];

  it("shares ₱300 as ₱50, ₱100, and ₱150 for savings of ₱1,000, ₱2,000, and ₱3,000", () => {
    const result = proportionalShares(peso(300), [person("a", 1000), person("b", 2000), person("c", 3000)]);
    expect(shareList(result)).toEqual([peso(50), peso(100), peso(150)]);
    expect(result).toMatchObject({ total: peso(300), remainder: 0, overall: peso(6000) });
  });

  it("shares ₱100 among three equal savers as ₱34, ₱33, ₱33 with nothing left in the fund", () => {
    const result = proportionalShares(peso(100), [person("a", 10), person("b", 10), person("c", 10)]);
    expect(shareList(result)).toEqual([peso(34), peso(33), peso(33)]);
    expect(result).toMatchObject({ total: peso(100), remainder: 0 });
  });

  it("gives equal shares only to equal savings", () => {
    const result = proportionalShares(peso(100), [person("a", 10), person("b", 30)]);
    expect(result.shares.get("a")).toBe(peso(25));
    expect(result.shares.get("b")).toBe(peso(75));
  });

  it("gives a participant with no savings no share and no rounding peso", () => {
    const result = proportionalShares(peso(100), [person("a", 0), person("b", 500)]);
    expect(result.shares.get("a")).toBe(0);
    expect(result.shares.get("b")).toBe(peso(100));
  });

  it("adds leftover centavos to the largest saver so the shares equal the whole fund", () => {
    const equal = proportionalShares(peso(100) + 50, [person("a", 10), person("b", 10)]);
    expect(shareList(equal)).toEqual([peso(50) + 50, peso(50)]);
    expect(equal).toMatchObject({ total: peso(100) + 50, remainder: 0 });
    const small = proportionalShares(50, [person("a", 10), person("b", 20)]);
    expect(shareList(small)).toEqual([0, 50]);
    expect(small).toMatchObject({ total: 50, remainder: 0 });
  });

  it("gives nothing when nobody has savings or the fund is empty", () => {
    expect(proportionalShares(peso(100), [person("a", 0), person("b", 0)])).toMatchObject({ total: 0, remainder: peso(100), overall: 0 });
    expect(proportionalShares(0, [person("a", 100)])).toMatchObject({ total: 0, remainder: 0 });
    expect(proportionalShares(peso(100), [])).toMatchObject({ total: 0, remainder: peso(100) });
  });

  it("serves the largest rounding loss first, then larger savings, then name", () => {
    // ₱10 over savings 1, 1, 2 (pesos): exact 2.5, 2.5, 5 -> bases 2, 2, 5, one peso left; equal losses and savings, so the name decides.
    const byName = proportionalShares(peso(10), [person("a", 1), person("b", 1), person("c", 2)]);
    expect(shareList(byName)).toEqual([peso(3), peso(2), peso(5)]);
    // ₱2 over savings 1 and 3: exact 0.5 and 1.5 -> bases 0 and 1, one peso left; equal losses, so the larger saver wins.
    const larger = proportionalShares(peso(2), [person("a", 1), person("b", 3)]);
    expect(shareList(larger)).toEqual([0, peso(2)]);
    // Savings 1, 2, 4 and ₱10: exact 1.43, 2.86, 5.71 -> bases 1, 2, 5, two pesos left to the two largest fractions (b, c).
    const fractions = proportionalShares(peso(10), [person("a", 1), person("b", 2), person("c", 4)]);
    expect(shareList(fractions)).toEqual([peso(1), peso(3), peso(6)]);
  });

  it("gives an under-₱1 exact share a peso only when its rounding loss is among the largest", () => {
    const result = proportionalShares(peso(100), [person("a", 1), person("b", 99_999)]);
    expect(result.shares.get("a")).toBe(0);
    expect(result.shares.get("b")).toBe(peso(100));
  });

  it("orders names by plain character code, like SQL collate C", () => {
    const four = [person("1", 10, "zoe"), person("2", 10, "Álvaro"), person("3", 10, "Zoe"), person("4", 10, "Alvaro")];
    const result = proportionalShares(peso(3), four);
    expect(result.shares.get("4")).toBe(peso(1)); // Alvaro
    expect(result.shares.get("3")).toBe(peso(1)); // Zoe
    expect(result.shares.get("1")).toBe(peso(1)); // zoe
    expect(result.shares.get("2")).toBe(0); // Álvaro sorts last
  });

  it("gives the same shares whatever the input order", () => {
    const people = [person("a", 10), person("b", 10), person("c", 10), person("d", 7)];
    const forward = proportionalShares(peso(100) + 33, people);
    const backward = proportionalShares(peso(100) + 33, [...people].reverse());
    for (const { id } of people) expect(backward.shares.get(id)).toBe(forward.shares.get(id));
  });

  it("keeps the total exact and every share close to its exact value over many generated cases", () => {
    let seed = 12345;
    const next = (max: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % max;
    };
    for (let round = 0; round < 300; round += 1) {
      const count = 1 + next(8);
      const people = Array.from({ length: count }, (_, index) => ({ id: `p${index}`, name: `n${next(5)}`, savingsCentavos: next(5_000_000) }));
      const fund = 1 + next(500_099);
      const result = proportionalShares(fund, people);
      const overall = people.reduce((sum, item) => sum + item.savingsCentavos, 0);
      if (overall === 0) {
        expect(result.total).toBe(0);
        continue;
      }
      expect(result.total).toBe(fund);
      expect(result.remainder).toBe(0);
      expect([...result.shares.values()].filter((share) => share % 100 !== 0).length).toBeLessThanOrEqual(1);
      for (const item of people) {
        const exact = (fund * item.savingsCentavos) / overall;
        expect(Math.abs((result.shares.get(item.id) ?? 0) - exact)).toBeLessThan(200);
      }
    }
  });

  it("keeps full precision for large funds", () => {
    const fund = 9_000_000_000_000; // ₱90 billion in centavos, beyond float-safe multiplication
    const result = proportionalShares(fund, [{ id: "a", name: "a", savingsCentavos: 3_000_000_000_001 }, { id: "b", name: "b", savingsCentavos: 6_000_000_000_001 }]);
    expect(result.total).toBe(fund);
    expect(result.remainder).toBe(0);
  });
});

describe("loan state", () => {
  const today = "2026-11-13";

  it("is open with the full balance before any payment", () => {
    const l = loan("a", "2026-11-03", peso(2000));
    expect(loanState(l, [l], today)).toMatchObject({ status: "open", balance_centavos: peso(2100), unpaid_interest_centavos: peso(100), unpaid_principal_centavos: peso(2000), due_date: "2026-12-03", overdue: false });
  });

  it("becomes overdue the day after the due date while a balance remains", () => {
    const l = loan("a", "2026-10-03", peso(2000));
    expect(loanState(l, [l], "2026-11-03").overdue).toBe(false);
    expect(loanState(l, [l], "2026-11-04").overdue).toBe(true);
  });

  it("is paid when interest and principal are both fully repaid (worked example A)", () => {
    const l = loan("a", "2026-11-03", peso(2000));
    const p1 = payment("a", l, "2026-11-04", peso(500), peso(100));
    const p2 = payment("a", l, "2026-11-05", peso(1600), 0);
    expect(loanState(l, [deposit("a", "2026-11-01", peso(10000)), l, p1], today)).toMatchObject({ balance_centavos: peso(1600), status: "open" });
    expect(loanState(l, [l, p1, p2], today)).toMatchObject({ balance_centavos: 0, status: "paid", interest_paid_centavos: peso(100), principal_paid_centavos: peso(2000) });
  });

  it("closes as withdrawn with balance 0 (worked example A step 4b)", () => {
    const l = loan("a", "2026-10-03", peso(2000));
    const p1 = payment("a", l, "2026-10-04", peso(500), peso(100));
    const w = loanWithdrawal("a", l, "2026-11-10", peso(1600), 0);
    expect(loanState(l, [l, p1, w], today)).toMatchObject({ status: "withdrawn", balance_centavos: 0, withdrawn_on: "2026-11-10", overdue: false });
  });

  it("ignores voided payments", () => {
    const l = loan("a", "2026-11-03", peso(2000));
    const p = { ...payment("a", l, "2026-11-04", peso(500), peso(100)), voided_at: "2026-11-05T00:00:00Z" };
    expect(loanState(l, [l, p], today).balance_centavos).toBe(peso(2100));
  });
});
