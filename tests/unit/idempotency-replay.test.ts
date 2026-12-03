import { describe, expect, it } from "vitest";
import { isIdempotencyReplay } from "@/lib/actions/idempotency";

describe("isIdempotencyReplay (feature 026)", () => {
  it("recognises a duplicate idempotency key", () => {
    expect(isIdempotencyReplay({ code: "23505", message: 'duplicate key value violates unique constraint "remittances_idempotency_key_key"' })).toBe(true);
    expect(isIdempotencyReplay({ code: "23505", message: "duplicate key", details: "Key (idempotency_key)=(abc) already exists." })).toBe(true);
  });
  it("does not hide other duplicate-key errors or other failures", () => {
    expect(isIdempotencyReplay({ code: "23505", message: 'duplicate key value violates unique constraint "units_name_unique"' })).toBe(false);
    expect(isIdempotencyReplay({ code: "23514", message: "idempotency_key" })).toBe(false);
    expect(isIdempotencyReplay(null)).toBe(false);
  });
});
