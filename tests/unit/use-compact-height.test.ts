import { readFileSync } from "node:fs";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { COMPACT_HEIGHT_PX, useCompactHeight } from "@/hooks/use-compact-height";

const original = window.matchMedia;
const setMatchMedia = (value: unknown) => Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value });

function mockHeight(height: number) {
  const listeners = new Set<() => void>();
  let current = height;
  setMatchMedia((query: string) => ({
    get matches() { return current <= Number(/max-height:\s*(\d+)px/.exec(query)?.[1]); },
    media: query,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  return (next: number) => { current = next; listeners.forEach((fn) => fn()); };
}

describe("useCompactHeight", () => {
  afterEach(() => setMatchMedia(original));

  it("is true at 500 px and false at 501 px", () => {
    mockHeight(500);
    expect(renderHook(() => useCompactHeight()).result.current).toBe(true);
    mockHeight(501);
    expect(renderHook(() => useCompactHeight()).result.current).toBe(false);
  });

  it("updates when the viewport height changes", () => {
    const setHeight = mockHeight(800);
    const { result } = renderHook(() => useCompactHeight());
    expect(result.current).toBe(false);
    act(() => setHeight(390));
    expect(result.current).toBe(true);
  });

  it("matches the `short` variant threshold in app/globals.css", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const match = /@custom-variant short \(@media \(max-height: ([\d.]+)rem\)\)/.exec(css);
    expect(match).not.toBeNull();
    expect(Number(match![1]) * 16).toBe(COMPACT_HEIGHT_PX);
  });
});
