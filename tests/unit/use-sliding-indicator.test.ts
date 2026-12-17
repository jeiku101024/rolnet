import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";

let observerCallback: () => void = () => {};
const disconnect = vi.fn();
const originalObserver = globalThis.ResizeObserver;

/** A group whose pressed item's fake box can be changed in place, like a real layout shift. */
function group(initial: { left: number; width: number }) {
  const box = { ...initial };
  const el = document.createElement("div");
  const item = document.createElement("button");
  item.setAttribute("data-pressed", "");
  Object.defineProperty(item, "offsetLeft", { get: () => box.left });
  Object.defineProperty(item, "offsetTop", { get: () => 2 });
  Object.defineProperty(item, "offsetWidth", { get: () => box.width });
  Object.defineProperty(item, "offsetHeight", { get: () => 44 });
  el.appendChild(item);
  return { el, move: (next: { left: number; width: number }) => Object.assign(box, next) };
}

describe("useSlidingIndicator", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    globalThis.ResizeObserver = class { constructor(cb: () => void) { observerCallback = cb; } observe() {} unobserve() {} disconnect = disconnect; } as unknown as typeof ResizeObserver;
  });
  afterEach(() => { vi.useRealTimers(); globalThis.ResizeObserver = originalObserver; disconnect.mockClear(); });

  it("measures the pressed item and turns transitions on one frame later", () => {
    const { el } = group({ left: 4, width: 90 });
    const { result } = renderHook(() => useSlidingIndicator({ current: el }, "a"));
    expect(result.current).toMatchObject({ x: 4, y: 2, w: 90, h: 44, base: 90, ready: false });
    act(() => { vi.advanceTimersByTime(20); });
    expect(result.current.ready).toBe(true);
  });

  it("stays not ready while the control is hidden (zero width) and measures once it appears", () => {
    const { el, move } = group({ left: 0, width: 0 });
    const { result } = renderHook(() => useSlidingIndicator({ current: el }, "a"));
    act(() => { vi.advanceTimersByTime(20); });
    expect(result.current.ready).toBe(false);
    move({ left: 6, width: 80 });
    act(() => { observerCallback(); });
    expect(result.current).toMatchObject({ x: 6, w: 80, base: 80 });
    act(() => { vi.advanceTimersByTime(20); });
    expect(result.current.ready).toBe(true);
  });

  it("re-measures when the value changes and keeps the first width as the base", () => {
    const { el, move } = group({ left: 4, width: 90 });
    const ref = { current: el };
    const { result, rerender } = renderHook(({ value }) => useSlidingIndicator(ref, value), { initialProps: { value: "a" } });
    move({ left: 94, width: 140 });
    rerender({ value: "b" });
    expect(result.current).toMatchObject({ x: 94, w: 140, base: 90 });
  });

  it("re-measures when the group resizes and disconnects on unmount", () => {
    const { el, move } = group({ left: 4, width: 90 });
    const { result, unmount } = renderHook(() => useSlidingIndicator({ current: el }, "a"));
    move({ left: 4, width: 100 });
    act(() => { observerCallback(); });
    expect(result.current.w).toBe(100);
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
