import { beforeEach, describe, expect, it, vi } from "vitest";

// Feature 026 (R11, F14): the staff approval actions check the caller and the id before any database call.

const rpc = vi.fn(async () => ({ error: null }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => ({ rpc }) }));
vi.mock("@/lib/auth/guards", () => ({ requirePermission: vi.fn() }));
vi.mock("@/lib/demo/mode", async () => ({ ...(await vi.importActual<typeof import("@/lib/demo/mode")>("@/lib/demo/mode")), demoMode: false }));

import { requirePermission } from "@/lib/auth/guards";
import { approveStaff, rejectStaff, setStaffStatus } from "@/app/actions/auth";

const userId = "0b3c3a6e-5b1c-4c52-9a3e-1f1d2f6c7a10";

beforeEach(() => {
  rpc.mockClear();
  vi.mocked(requirePermission).mockReset();
  vi.mocked(requirePermission).mockResolvedValue({ role: "owner" } as Awaited<ReturnType<typeof requirePermission>>);
});

describe("staff approval actions", () => {
  it("refuse a caller who is not allowed to manage users, before any database call", async () => {
    vi.mocked(requirePermission).mockRejectedValue(new Error("redirect to /forbidden"));
    for (const result of [await approveStaff(userId), await rejectStaff(userId, "no"), await setStaffStatus(userId, "deactivated")]) {
      expect(result.ok).toBe(false);
    }
    expect(requirePermission).toHaveBeenCalledWith("manage_users");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("reject an id that is not a UUID", async () => {
    expect((await approveStaff("not-a-uuid")).ok).toBe(false);
    expect((await rejectStaff("1; drop table profiles")).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("call the database function for the owner with a valid id", async () => {
    expect((await approveStaff(userId)).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith("approve_staff_registration", { p_user_id: userId });
  });

  it("turn a database refusal into a failed result, not a silent success", async () => {
    rpc.mockResolvedValueOnce({ error: { message: "permission denied" } } as never);
    expect((await approveStaff(userId)).ok).toBe(false);
  });
});
