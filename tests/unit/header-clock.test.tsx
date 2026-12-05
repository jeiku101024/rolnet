import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeaderClock } from "@/components/navigation/header-clock";

describe("HeaderClock", () => {
  afterEach(() => vi.useRealTimers());

  it("shows the fleet-timezone date and a time that ticks every second", () => {
    vi.useFakeTimers();
    // 2026-12-05 13:30:05 UTC is 21:30:05 in Asia/Manila (UTC+8).
    vi.setSystemTime(new Date("2026-12-05T13:30:05Z"));
    render(<HeaderClock />);
    const clock = screen.getByRole("time", { hidden: true }) as HTMLTimeElement;
    expect(clock.textContent).toContain("Dec 5, 2026");
    expect(clock.textContent).toMatch(/9:30:05\s?pm/i);

    act(() => { vi.advanceTimersByTime(1000); });
    expect(clock.textContent).toMatch(/9:30:06\s?pm/i);
  });
});
