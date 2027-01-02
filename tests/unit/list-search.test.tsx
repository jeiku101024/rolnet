import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));

import { ListSearch } from "@/components/ui/list-search";

afterEach(() => { cleanup(); mocks.replace.mockReset(); vi.useRealTimers(); window.history.replaceState(null, "", "/"); });

describe("ListSearch local mode (feature 039)", () => {
  it("reports every keystroke, never navigates, shows no busy state and keeps the address current", () => {
    vi.useFakeTimers();
    const onType = vi.fn();
    render(<ListSearch pathname="/units" searchParams={{}} initialValue="" onType={onType} local placeholder="Search units" />);
    const box = screen.getByPlaceholderText("Search units");
    for (const text of ["a", "ab", "abc"]) fireEvent.change(box, { target: { value: text } });
    expect(onType).toHaveBeenCalledWith("ab");
    expect(onType).toHaveBeenLastCalledWith("abc");
    act(() => { vi.advanceTimersByTime(500); });
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(screen.queryByText("Searching…")).toBeNull();
    expect(box.getAttribute("aria-busy")).toBe("false");
    expect(window.location.search).toBe("?q=abc");
  });

  it("Clear empties the box and removes q from the address", () => {
    window.history.replaceState(null, "", "/units?q=abc");
    const onType = vi.fn();
    render(<ListSearch pathname="/units" searchParams={{ q: "abc" }} initialValue="abc" onType={onType} local placeholder="Search units" />);
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect((screen.getByPlaceholderText("Search units") as HTMLInputElement).value).toBe("");
    expect(onType).toHaveBeenLastCalledWith("");
    expect(window.location.search).toBe("");
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
