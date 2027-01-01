import { describe, expect, it } from "vitest";
import { unitLabel, unitShortLabel } from "@/lib/expenses/unit-label";

const unit = { name: "ROLNET-1", body_number: "0607", plate_number: "TRB 4137" };

describe("unit labels (feature 032)", () => {
  it("joins name, body number and plate number", () => {
    expect(unitLabel(unit)).toBe("ROLNET-1 · Body 0607 · TRB 4137");
  });
  it("has a short form with the name and body number", () => {
    expect(unitShortLabel(unit)).toBe("ROLNET-1 · Body 0607");
  });
  it("returns a name that starts with = as plain text", () => {
    expect(unitLabel({ ...unit, name: "=SUM(A1)" })).toBe("=SUM(A1) · Body 0607 · TRB 4137");
  });
});
