import { describe, expect, it } from "vitest";
import { createAccountSchema, fieldErrorsFrom } from "@/lib/superadmin/schema";

const valid = { displayName: "Ana Reyes", email: "Ana@Example.com", password: "12345678", role: "owner" };

describe("Add account form rules", () => {
  it("accepts a valid owner and lower-cases the email", () => {
    const parsed = createAccountSchema.parse(valid);
    expect(parsed).toMatchObject({ email: "ana@example.com", role: "owner", displayName: "Ana Reyes" });
  });

  it("rejects a 7-character password and accepts 8 with no other rule", () => {
    expect(createAccountSchema.safeParse({ ...valid, password: "1234567" }).success).toBe(false);
    expect(createAccountSchema.safeParse({ ...valid, password: "aaaaaaaa" }).success).toBe(true);
  });

  it("rejects a missing or over-long name, a bad email and an unknown role", () => {
    expect(createAccountSchema.safeParse({ ...valid, displayName: "   " }).success).toBe(false);
    expect(createAccountSchema.safeParse({ ...valid, displayName: "x".repeat(121) }).success).toBe(false);
    expect(createAccountSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(createAccountSchema.safeParse({ ...valid, role: "admin" }).success).toBe(false);
  });

  it("defaults the role to staff", () => {
    const rest: Partial<typeof valid> = { ...valid };
    delete rest.role;
    expect(createAccountSchema.parse(rest).role).toBe("staff");
  });

  it("names each problem by its field", () => {
    const result = createAccountSchema.safeParse({ ...valid, displayName: "", password: "short" });
    expect(result.success).toBe(false);
    if (!result.success) expect(Object.keys(fieldErrorsFrom(result.error)).sort()).toEqual(["displayName", "password"]);
  });
});
