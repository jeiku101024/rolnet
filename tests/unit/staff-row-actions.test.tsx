import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const markSaved = vi.fn();
vi.mock("@/components/ui/save-feedback", () => ({ useSaveFeedback: () => markSaved }));

import { StaffRowActions } from "@/components/settings/staff-row-actions";

type Outcome = { ok: boolean; message?: string };
const ok: Outcome = { ok: true };

function setup(status: string, overrides: Partial<Record<"approve" | "reject" | "deactivate", (id: string) => Promise<Outcome>>> = {}) {
  const actions = {
    approve: vi.fn(async () => ok),
    reject: vi.fn(async () => ok),
    deactivate: vi.fn(async () => ok),
    ...overrides,
  };
  render(<StaffRowActions userId="user-1" status={status} {...actions} />);
  return actions;
}

function deferred() {
  let resolve!: (value: Outcome) => void;
  const promise = new Promise<Outcome>((r) => { resolve = r; });
  return { promise, resolve };
}

beforeEach(() => markSaved.mockClear());
afterEach(cleanup);

describe("StaffRowActions look (feature 030)", () => {
  it("shows Approve and Reject, each with an icon, for a pending account", () => {
    setup("pending");
    for (const name of ["Approve", "Reject"]) {
      const button = screen.getByRole("button", { name });
      expect(button.querySelector("svg")).toBeTruthy();
    }
    expect(screen.queryByRole("button", { name: "Deactivate" })).toBeNull();
    expect(screen.getByRole("button", { name: "Approve" }).className).toContain("bg-ok");
    expect(screen.getByRole("button", { name: "Reject" }).className).toContain("bg-destructive/10");
  });

  it("shows only Deactivate for an approved account", () => {
    setup("approved");
    expect(screen.getByRole("button", { name: "Deactivate" }).querySelector("svg")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });

  it("shows no buttons for rejected or deactivated accounts", () => {
    for (const status of ["rejected", "deactivated"]) {
      const { container } = render(<StaffRowActions userId="u" status={status} approve={async () => ok} reject={async () => ok} deactivate={async () => ok} />);
      expect(container.querySelectorAll("button").length).toBe(0);
    }
  });

  it("uses the pointer cursor, a blocked cursor when disabled and no press nudge under reduced motion", () => {
    setup("pending");
    const { className } = screen.getByRole("button", { name: "Approve" });
    expect(className).toContain("cursor-pointer");
    expect(className).toContain("aria-disabled:cursor-not-allowed");
    expect(className).toContain("motion-reduce:active:translate-y-0");
  });
});

describe("StaffRowActions behavior (feature 030)", () => {
  it("shows the busy label, locks every button and sends once on a double press", async () => {
    const gate = deferred();
    const actions = setup("pending", { approve: vi.fn(() => gate.promise) });
    const approve = screen.getByRole("button", { name: "Approve" });
    fireEvent.click(approve);
    fireEvent.click(approve);
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    const busy = await screen.findByRole("button", { name: "Approving…" });
    expect(busy.getAttribute("aria-busy")).toBe("true");
    expect(busy.getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("button", { name: "Reject" }).getAttribute("aria-disabled")).toBe("true");
    expect(busy.querySelector("svg")?.getAttribute("class")).toContain("motion-reduce:animate-none");
    await act(async () => { gate.resolve(ok); await gate.promise; });
    expect(actions.approve).toHaveBeenCalledTimes(1);
    expect(actions.reject).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("button", { name: "Approve" }).getAttribute("aria-disabled")).toBeNull());
  });

  it("marks the row saved after a successful change", async () => {
    const actions = setup("pending");
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(markSaved).toHaveBeenCalledWith("user-1"));
    expect(actions.reject).toHaveBeenCalledWith("user-1");
    expect(markSaved).toHaveBeenCalledTimes(1);
  });

  it("marks the row saved after a successful Deactivate", async () => {
    const actions = setup("approved");
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    await waitFor(() => expect(markSaved).toHaveBeenCalledWith("user-1"));
    expect(actions.deactivate).toHaveBeenCalledWith("user-1");
  });

  it("shows the failure message, unlocks the buttons and does not mark the row saved", async () => {
    setup("pending", { approve: async () => ({ ok: false, message: "Could not approve this account. Reload the page and try again." }) });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Could not approve this account.");
    expect(markSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Reject" }).getAttribute("aria-disabled")).toBeNull();
  });

  it("adds the last-owner hint to a failed Deactivate", async () => {
    setup("approved", { deactivate: async () => ({ ok: false, message: "Could not change this account." }) });
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    expect((await screen.findByRole("alert")).textContent).toContain("only owner account");
  });

  it("shows the connection message when the request throws and unlocks", async () => {
    setup("pending", { reject: async () => { throw new TypeError("fetch failed"); } });
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Could not reach the server");
    expect(screen.getByRole("button", { name: "Approve" }).getAttribute("aria-disabled")).toBeNull();
  });

  it("clears the notice on the next press", async () => {
    let calls = 0;
    setup("pending", { approve: async () => (calls++ === 0 ? { ok: false, message: "Nope." } : ok) });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
});
