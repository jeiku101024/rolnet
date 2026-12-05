import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavigationRail } from "@/components/navigation/navigation-rail";
import { getNavigationGroups } from "@/lib/navigation/items";

vi.mock("next/navigation", () => ({ usePathname: () => "/units" }));
vi.mock("@/app/actions/auth", () => ({ signOut: vi.fn() }));

const groups = getNavigationGroups({ role: "owner", accountStatus: "approved" });

describe("NavigationRail", () => {
  afterEach(cleanup);

  it("renders one named link per destination and marks the current page", () => {
    render(<NavigationRail groups={groups} homeHref="/dashboard" onExpand={() => undefined} />);
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    const destinations = groups.flatMap((group) => group.destinations);
    for (const destination of destinations) {
      expect(nav.querySelector(`a[aria-label="${destination.label}"]`)).toHaveAttribute("href", destination.href);
    }
    expect(nav.querySelector('a[aria-current="page"]')).toHaveAttribute("href", "/units");
    expect(nav.querySelectorAll('a[aria-current="page"]')).toHaveLength(1);
  });

  it("opens the full menu from the expand button and keeps Logout reachable", () => {
    const onExpand = vi.fn();
    render(<NavigationRail groups={groups} homeHref="/dashboard" onExpand={onExpand} />);
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });
});
