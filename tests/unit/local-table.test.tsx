import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/drivers" }));

import { LocalTable, type LocalRow } from "@/components/ui/local-table";
import { finishListPage } from "@/lib/pagination/list-page";

const rows: LocalRow[] = [
  { key: "1", text: "ana reyes 0917 d01-11", node: <tr><td>Ana Reyes</td></tr> },
  { key: "2", text: "ben cruz 0918 d02-22", node: <tr><td>Ben Cruz</td></tr> },
  { key: "3", text: "cara lim 0919 d03-33", node: <tr><td>Cara Lim</td></tr> },
];
const list = { pathname: "/drivers", searchParams: {}, q: "", state: finishListPage(3, 1), searchLabel: "Search drivers" };
const shown = () => screen.queryAllByRole("row").slice(1).length;

afterEach(() => { cleanup(); window.history.replaceState(null, "", "/"); });

describe("LocalTable search (feature 039)", () => {
  it("filters per keystroke on name, phone or license number with no busy state", () => {
    render(<LocalTable list={list} headers={["Driver"]} rows={rows} />);
    const box = screen.getByPlaceholderText("Search drivers…");
    expect(shown()).toBe(3);
    fireEvent.change(box, { target: { value: " BEN " } });
    expect(shown()).toBe(1);
    fireEvent.change(box, { target: { value: "0919" } });
    expect(screen.getByText("Cara Lim")).toBeTruthy();
    fireEvent.change(box, { target: { value: "d02" } });
    expect(screen.getByText("Ben Cruz")).toBeTruthy();
    expect(screen.queryByText("Searching…")).toBeNull();
  });

  it("shows a no-match message with Clear search, which restores every row", () => {
    render(<LocalTable list={list} headers={["Driver"]} rows={rows} />);
    fireEvent.change(screen.getByPlaceholderText("Search drivers…"), { target: { value: "zzz" } });
    expect(shown()).toBe(0);
    fireEvent.click(screen.getByText("Clear search", { selector: "button.muted-link" }));
    expect(shown()).toBe(3);
  });
});
