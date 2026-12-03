import { describe, expect, it, vi } from "vitest";
import { resolveDemoMode } from "@/lib/demo/mode";

describe("demo mode production lock (feature 026, FR-010)", () => {
  it("is off without the flag", () => {
    expect(resolveDemoMode({ nodeEnv: "development" })).toBe(false);
  });
  it("stays on in development", () => {
    expect(resolveDemoMode({ flag: "true", nodeEnv: "development", supabaseUrl: "https://abc.supabase.co" })).toBe(true);
  });
  it("stays on in production with no Supabase URL (the local demo build)", () => {
    expect(resolveDemoMode({ flag: "true", nodeEnv: "production" })).toBe(true);
  });
  it("stays on in production when Supabase is local", () => {
    expect(resolveDemoMode({ flag: "true", nodeEnv: "production", supabaseUrl: "http://127.0.0.1:54321" })).toBe(true);
    expect(resolveDemoMode({ flag: "true", nodeEnv: "production", supabaseUrl: "http://localhost:54321" })).toBe(true);
  });
  it("is ignored in production with a real Supabase URL", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveDemoMode({ flag: "true", nodeEnv: "production", supabaseUrl: "https://abc.supabase.co" })).toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
  it("does not treat a lookalike host as local", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveDemoMode({ flag: "true", nodeEnv: "production", supabaseUrl: "https://localhost.evil.com" })).toBe(false);
  });
});
