import { describe, expect, it } from "vitest";
import { centavosSchema, isoDateSchema, positiveCentavosSchema, uuidSchema } from "@/lib/validation/common";

describe("shared validation schemas (feature 026)", () => {
  it("caps money at 999999999 centavos", () => {
    expect(centavosSchema.safeParse(999_999_999).success).toBe(true);
    expect(centavosSchema.safeParse(1_000_000_000).success).toBe(false);
  });
  it("rejects negative and fractional centavos", () => {
    expect(centavosSchema.safeParse(-1).success).toBe(false);
    expect(centavosSchema.safeParse(1.5).success).toBe(false);
    expect(centavosSchema.safeParse(0).success).toBe(true);
  });
  it("positive money rejects zero", () => {
    expect(positiveCentavosSchema.safeParse(0).success).toBe(false);
    expect(positiveCentavosSchema.safeParse(1).success).toBe(true);
  });
  it("accepts only real calendar dates", () => {
    expect(isoDateSchema.safeParse("2026-02-28").success).toBe(true);
    expect(isoDateSchema.safeParse("2026-02-31").success).toBe(false);
    expect(isoDateSchema.safeParse("12/01/2026").success).toBe(false);
  });
  it("accepts only UUIDs", () => {
    expect(uuidSchema.safeParse("not-a-uuid").success).toBe(false);
    expect(uuidSchema.safeParse(crypto.randomUUID()).success).toBe(true);
  });
});
