import { beforeEach, describe, expect, it, vi } from "vitest";

const createUser = vi.hoisted(() => vi.fn());
const isSuperAdminSession = vi.hoisted(() => vi.fn());

vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));
// CI runs the tests with demo mode on; these tests are about the real (non-demo) path.
vi.mock("@/lib/demo/mode", () => ({ demoMode: false }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/same-origin", () => ({ assertSameOrigin: vi.fn(async () => undefined) }));
vi.mock("@/lib/superadmin/session", () => ({ isSuperAdminSession }));
vi.mock("@/lib/supabase/service", () => ({ createSupabaseServiceClient: () => ({ auth: { admin: { createUser } } }) }));

import { createAccountAction } from "@/app/actions/super-admin";

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ displayName: "Ana Reyes", email: "ana@example.com", password: "12345678", role: "owner", ...overrides })) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  isSuperAdminSession.mockResolvedValue(true);
  createUser.mockResolvedValue({ data: {}, error: null });
});

describe("createAccountAction", () => {
  it("refuses anyone but the super admin and never calls the admin API", async () => {
    isSuperAdminSession.mockResolvedValue(false);
    expect(await createAccountAction(null, form())).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(createUser).not.toHaveBeenCalled();
  });

  it("creates a confirmed account carrying the role in app_metadata", async () => {
    expect(await createAccountAction(null, form())).toMatchObject({ ok: true });
    expect(createUser).toHaveBeenCalledWith({
      email: "ana@example.com",
      password: "12345678",
      email_confirm: true,
      user_metadata: { display_name: "Ana Reyes" },
      app_metadata: { provisioned_by: "super_admin", provisioned_role: "owner" },
    });
  });

  it("shows a duplicate email against the email field and keeps what was typed, not the password", async () => {
    createUser.mockResolvedValue({ data: null, error: { code: "email_exists", message: "A user with this email address has already been registered" } });
    const result = await createAccountAction(null, form());
    expect(result).toMatchObject({ ok: false, fieldErrors: { email: ["This email is already in use."] }, values: { displayName: "Ana Reyes", email: "ana@example.com", role: "owner" } });
    expect(JSON.stringify(result)).not.toContain("12345678");
  });

  it("creates nothing when a field is invalid, and names the fields", async () => {
    const result = await createAccountAction(null, form({ password: "short", displayName: "" }));
    expect(result).toMatchObject({ ok: false });
    expect(Object.keys((result as { fieldErrors: object }).fieldErrors).sort()).toEqual(["displayName", "password"]);
    expect(createUser).not.toHaveBeenCalled();
  });

  it("reports an unexpected failure in plain words", async () => {
    createUser.mockResolvedValue({ data: null, error: { code: "unexpected_failure", message: "boom" } });
    expect(await createAccountAction(null, form())).toMatchObject({ ok: false, code: "CREATE_FAILED" });
  });
});
