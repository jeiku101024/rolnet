import { beforeEach, describe, expect, it, vi } from "vitest";
import { pbkdf2Sync, randomBytes } from "node:crypto";

const throttle = vi.hoisted(() => ({ clientKey: vi.fn(async () => "key"), isLocked: vi.fn(async () => false), recordFailure: vi.fn(async () => undefined), recordSuccess: vi.fn(async () => undefined) }));
const session = vi.hoisted(() => ({ startSuperAdminSession: vi.fn(async () => undefined), clearSuperAdminSession: vi.fn(async () => undefined), isSuperAdminSession: vi.fn(async () => false) }));
const signInWithPassword = vi.hoisted(() => vi.fn(async () => ({ data: null, error: { message: "bad" } })));

vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/same-origin", () => ({ assertSameOrigin: vi.fn(async () => undefined) }));
vi.mock("@/lib/auth/guards", () => ({ requirePermission: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn(async () => ({ auth: { signInWithPassword, signOut: vi.fn(async () => ({ error: null })) }, from: vi.fn() })) }));
vi.mock("@/lib/superadmin/throttle", () => throttle);
vi.mock("@/lib/superadmin/session", () => session);

const salt = randomBytes(16);
const hash = `pbkdf2-sha256$1000$${salt.toString("base64")}$${pbkdf2Sync("right-password", salt, 1000, 32, "sha256").toString("base64")}`;

function form(email: string, password: string) {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  return data;
}

async function load() {
  vi.resetModules();
  return import("@/app/actions/auth");
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.SUPERADMIN_USERNAME = "jefmaejakerolnet";
  process.env.SUPERADMIN_PASSWORD_HASH = hash;
  process.env.SUPERADMIN_SESSION_SECRET = "secret";
  process.env.NEXT_PUBLIC_DEMO_MODE = "false";
});

describe("super admin sign-in", () => {
  it("starts a session for the right credential, ignoring case and spaces in the username", async () => {
    const { signIn } = await load();
    expect(await signIn(form("  JefMaeJakeRolnet ", "right-password"))).toMatchObject({ ok: true });
    expect(session.startSuperAdminSession).toHaveBeenCalledOnce();
    expect(throttle.recordSuccess).toHaveBeenCalledWith("key");
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("gives a wrong password, a locked key and any other username the identical failure", async () => {
    const { signIn } = await load();
    const wrongPassword = await signIn(form("jefmaejakerolnet", "nope"));
    throttle.isLocked.mockResolvedValueOnce(true);
    const locked = await signIn(form("jefmaejakerolnet", "right-password"));
    const otherName = await signIn(form("somebody", "right-password"));
    expect(wrongPassword).toEqual({ ok: false, code: "AUTH_FAILED", message: "Email or password is incorrect." });
    expect(locked).toEqual(wrongPassword);
    expect(otherName).toEqual(wrongPassword);
    expect(throttle.recordFailure).toHaveBeenCalledOnce();
    expect(session.startSuperAdminSession).not.toHaveBeenCalled();
  });

  it("does not touch the throttle for an ordinary email login", async () => {
    const { signIn } = await load();
    expect(await signIn(form("owner@example.com", "password1"))).toMatchObject({ ok: false, code: "AUTH_FAILED" });
    expect(signInWithPassword).toHaveBeenCalledOnce();
    expect(throttle.isLocked).not.toHaveBeenCalled();
  });

  it("treats the reserved name as an ordinary failed login when the settings are missing", async () => {
    process.env.SUPERADMIN_PASSWORD_HASH = "";
    const { signIn } = await load();
    expect(await signIn(form("jefmaejakerolnet", "right-password"))).toEqual({ ok: false, code: "AUTH_FAILED", message: "Email or password is incorrect." });
    expect(session.startSuperAdminSession).not.toHaveBeenCalled();
  });

  it("is switched off in demo mode", async () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = "true";
    const { signIn } = await load();
    expect(await signIn(form("jefmaejakerolnet", "right-password"))).toMatchObject({ ok: false });
    expect(session.startSuperAdminSession).not.toHaveBeenCalled();
  });
});
