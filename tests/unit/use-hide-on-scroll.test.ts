import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";

function scrollTo(y: number) {
  Object.defineProperty(window, "scrollY", { configurable: true, value: y });
  window.dispatchEvent(new Event("scroll"));
}

describe("useHideOnScroll", () => {
  it("hides on scroll down, shows on scroll up and near the top", () => {
    scrollTo(0);
    const { result } = renderHook(() => useHideOnScroll(true));
    expect(result.current).toBe(false);
    act(() => scrollTo(200));
    expect(result.current).toBe(true);
    act(() => scrollTo(150));
    expect(result.current).toBe(false);
    act(() => scrollTo(400));
    expect(result.current).toBe(true);
    act(() => scrollTo(10));
    expect(result.current).toBe(false);
  });

  it("ignores tiny movements", () => {
    scrollTo(200);
    const { result } = renderHook(() => useHideOnScroll(true));
    act(() => scrollTo(204));
    expect(result.current).toBe(false);
  });

  it("never hides when disabled", () => {
    scrollTo(0);
    const { result } = renderHook(() => useHideOnScroll(false));
    act(() => scrollTo(500));
    expect(result.current).toBe(false);
  });
});
