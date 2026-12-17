import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SegmentedToggle } from "@/components/ui/segmented-toggle";

const originalMatchMedia = window.matchMedia;
const originalObserver = globalThis.ResizeObserver;
let fireResize: () => void = () => {};

// jsdom has no layout, so give each button a fake box derived from its position among its siblings.
function fakeLayout() {
  const widths: Record<string, number> = { List: 60, Daily: 120 };
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get() { return widths[(this as HTMLElement).textContent?.split(" ")[0] ?? ""] ?? 0; } });
  Object.defineProperty(HTMLElement.prototype, "offsetLeft", { configurable: true, get() { return (this as HTMLElement).textContent?.startsWith("Daily") ? 62 : 2; } });
  Object.defineProperty(HTMLElement.prototype, "offsetTop", { configurable: true, get() { return 2; } });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get() { return 44; } });
}
function clearLayout() {
  for (const key of ["offsetWidth", "offsetLeft", "offsetTop", "offsetHeight"]) delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
}
function mockReducedMotion(matches: boolean) {
  Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: (query: string) => ({ matches, media: query, addEventListener: () => {}, removeEventListener: () => {} }) });
}

const options = [{ value: "list", label: "List view" }, { value: "daily", label: "Daily assignment view" }];
const toggle = (value: string, onChange = vi.fn()) => <SegmentedToggle label="Units view" value={value} options={options} onChange={onChange} />;
const indicator = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="toggle-group-indicator"]');

describe("ToggleGroup sliding indicator", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    globalThis.ResizeObserver = class { constructor(cb: () => void) { fireResize = cb; } observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
    mockReducedMotion(false);
    fakeLayout();
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); globalThis.ResizeObserver = originalObserver; window.matchMedia = originalMatchMedia; clearLayout(); });

  it("renders one aria-hidden indicator placed on the pressed option, not ready on first render", () => {
    const { container } = render(toggle("list"));
    const el = indicator(container)!;
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el.style.getPropertyValue("--seg-x")).toBe("2px");
    expect(el.style.getPropertyValue("--seg-w")).toBe("60px");
    expect(el).toHaveAttribute("data-ready", "false");
    act(() => { vi.advanceTimersByTime(20); });
    expect(indicator(container)).toHaveAttribute("data-ready", "true");
  });

  it("moves the same indicator element to the newly pressed option", () => {
    const { container, rerender } = render(toggle("list"));
    act(() => { vi.advanceTimersByTime(20); });
    const before = indicator(container);
    rerender(toggle("daily"));
    const after = indicator(container)!;
    expect(after).toBe(before);
    expect(after.style.getPropertyValue("--seg-x")).toBe("62px");
    expect(after.style.getPropertyValue("--seg-w")).toBe("120px");
    expect(after.style.getPropertyValue("--seg-base")).toBe("60px");
  });

  it("keeps selection behavior: pressing another option calls onChange once, pressing the selected one does nothing", () => {
    const onChange = vi.fn();
    render(toggle("list", onChange));
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Daily assignment view" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("daily");
  });

  it("re-measures when the group resizes", () => {
    const { container } = render(toggle("daily"));
    expect(indicator(container)!.style.getPropertyValue("--seg-w")).toBe("120px");
    act(() => { fireResize(); });
    expect(indicator(container)!.style.getPropertyValue("--seg-x")).toBe("62px");
  });

  it("does not render an indicator while the group has no width (hidden)", () => {
    clearLayout();
    const { container } = render(toggle("list"));
    expect(indicator(container)).toBeNull();
  });

  it("with reduced motion, leaves a ghost at the old position that is removed on animationend, and replaces it on the next change", () => {
    mockReducedMotion(true);
    const { container, rerender } = render(toggle("list"));
    act(() => { vi.advanceTimersByTime(20); });
    expect(container.querySelector('[data-slot="toggle-group-ghost"]')).toBeNull();
    rerender(toggle("daily"));
    const ghost = container.querySelector<HTMLElement>('[data-slot="toggle-group-ghost"]')!;
    expect(ghost.style.getPropertyValue("--seg-x")).toBe("2px");
    expect(indicator(container)).toHaveAttribute("data-swap", "true");
    rerender(toggle("list"));
    expect(container.querySelectorAll('[data-slot="toggle-group-ghost"]')).toHaveLength(1);
    fireEvent.animationEnd(container.querySelector('[data-slot="toggle-group-ghost"]')!);
    expect(container.querySelector('[data-slot="toggle-group-ghost"]')).toBeNull();
  });

  it("without reduced motion, never renders a ghost", () => {
    const { container, rerender } = render(toggle("list"));
    act(() => { vi.advanceTimersByTime(20); });
    rerender(toggle("daily"));
    expect(container.querySelector('[data-slot="toggle-group-ghost"]')).toBeNull();
  });
});
