import { describe, expect, it } from "vitest";
import { formatPesos, formatWholePesos } from "@/lib/money/centavos";

describe("formatWholePesos", () => {
  it("drops the decimals when the amount is a whole peso", () => {
    expect(formatWholePesos(3400)).toBe("₱34");
    expect(formatWholePesos(0)).toBe("₱0");
    expect(formatWholePesos(123400)).toBe("₱1,234");
  });

  it("keeps the centavos when the amount has them", () => {
    expect(formatWholePesos(5050)).toBe(formatPesos(5050));
    expect(formatWholePesos(5050)).toContain("50.50");
  });
});
