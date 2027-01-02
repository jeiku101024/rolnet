import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

const mocks = vi.hoisted(() => ({ addParticipants: vi.fn(), refresh: vi.fn(), push: vi.fn() }));
vi.mock("@/app/actions/sinking-fund", () => ({ addParticipants: mocks.addParticipants }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh, push: mocks.push }) }));

import { ToastProvider } from "@/components/ui/toast";
import { AddParticipantDialog } from "@/components/sinking-fund/dialogs/add-participant-dialog";

const drivers = [
  { id: "00000000-0000-4000-8000-0000000000a1", full_name: "Ana Reyes" },
  { id: "00000000-0000-4000-8000-0000000000b2", full_name: "Ben Cruz" },
  { id: "00000000-0000-4000-8000-0000000000c3", full_name: "Cara Lim" },
];
const wrap = (node: ReactNode) => render(<ToastProvider>{node}</ToastProvider>);
const open = (onOpenChange = vi.fn()) => wrap(<AddParticipantDialog drivers={drivers} open onOpenChange={onOpenChange} />);
const press = async (name: string | RegExp) => { await act(async () => { fireEvent.click(screen.getByRole("button", { name })); }); };
const pick = async (label: string) => {
  const box = screen.getByRole("combobox", { name: "Import from drivers" });
  await act(async () => { fireEvent.click(box); });
  await act(async () => { fireEvent.mouseDown(screen.getByRole("option", { name: new RegExp(label) })); });
};
const typeName = (index: number, value: string) => fireEvent.change(screen.getByLabelText(`Name ${index}`), { target: { value } });

beforeEach(() => { for (const mock of Object.values(mocks)) mock.mockReset(); mocks.addParticipants.mockResolvedValue({ ok: true, data: { ids: ["x"] } }); });
afterEach(() => cleanup());

describe("AddParticipantDialog (feature 033)", () => {
  it("has no Notes field and no Clear driver link", () => {
    open();
    expect(screen.queryByLabelText(/notes/i)).toBeNull();
    expect(screen.queryByText(/clear driver/i)).toBeNull();
  });

  it("picking drivers adds chips, leaves the name box empty, and a driver alone enables Save", async () => {
    open();
    expect(screen.getByRole("button", { name: "Save participant" })).toBeDisabled();
    await pick("Ana Reyes");
    await pick("Ben Cruz");
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Ana Reyes", "Ben Cruz"]);
    expect((screen.getByLabelText("Name 1") as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("button", { name: "Save 2 participants" })).toBeEnabled();
  });

  it("does not offer a driver that is already a chip", async () => {
    open();
    await pick("Ana Reyes");
    await act(async () => { fireEvent.click(screen.getByRole("combobox", { name: "Import from drivers" })); });
    expect(screen.queryByRole("option", { name: /Ana Reyes/ })).toBeNull();
    expect(screen.getByRole("option", { name: /Ben Cruz/ })).toBeInTheDocument();
  });

  it("the x on a chip removes the entry completely", async () => {
    open();
    await pick("Ana Reyes");
    await press("Remove Ana Reyes");
    expect(screen.queryByText("Ana Reyes")).toBeNull();
    expect((screen.getByLabelText("Name 1") as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("button", { name: "Save participant" })).toBeDisabled();
  });

  it("Add all drivers adds each available driver once", async () => {
    open();
    await pick("Ana Reyes");
    await press("Add all drivers");
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Ana Reyes", "Ben Cruz", "Cara Lim"]);
    expect(screen.queryByRole("button", { name: "Add all drivers" })).toBeNull();
  });

  it("saves a mix of two drivers and two typed names as four entries, and ignores an empty row", async () => {
    const onOpenChange = vi.fn();
    open(onOpenChange);
    await pick("Ana Reyes");
    await pick("Ben Cruz");
    typeName(1, "  Dina  ");
    await press("Add another name");
    typeName(2, "Eli");
    await press("Add another name"); // left empty
    await press("Save 4 participants");
    expect(mocks.addParticipants).toHaveBeenCalledTimes(1);
    expect(mocks.addParticipants).toHaveBeenCalledWith({ entries: [{ name: "Dina" }, { driverId: drivers[0].id }, { driverId: drivers[1].id }, { name: "Eli" }] });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("flags a repeated name and sends nothing", async () => {
    open();
    typeName(1, "Dina");
    await press("Add another name");
    typeName(2, "dina");
    await press("Save 2 participants");
    expect(mocks.addParticipants).not.toHaveBeenCalled();
    expect(screen.getByText("dina appears more than once in the list.")).toBeInTheDocument();
  });

  it("flags a typed name that is an available driver and asks to pick the driver", async () => {
    open();
    typeName(1, "Cara Lim");
    await press("Save participant");
    expect(mocks.addParticipants).not.toHaveBeenCalled();
    expect(screen.getByText("Pick Cara Lim from the driver list instead.")).toBeInTheDocument();
  });

  it("shows a server refusal on the named row and keeps the list", async () => {
    mocks.addParticipants.mockResolvedValue({ ok: false, message: "A participant named Dina already exists." });
    open();
    await pick("Ana Reyes");
    typeName(1, "Dina");
    await press("Save 2 participants");
    expect(screen.getByText("A participant named Dina already exists.")).toBeInTheDocument();
    expect((screen.getByLabelText("Name 1") as HTMLInputElement).value).toBe("Dina");
    expect(screen.getByText("Ana Reyes")).toBeInTheDocument();
  });

  it("double tapping Save sends one request", async () => {
    let finish: (value: unknown) => void = () => undefined;
    mocks.addParticipants.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    open();
    typeName(1, "Dina");
    const save = screen.getByRole("button", { name: "Save participant" });
    await act(async () => { fireEvent.click(save); });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /saving/i })); });
    expect(mocks.addParticipants).toHaveBeenCalledTimes(1);
    await act(async () => { finish({ ok: true, data: { ids: ["x"] } }); });
  });

  it("starts empty every time it opens", () => {
    const first = open();
    typeName(1, "Leftover");
    first.unmount();
    open();
    expect((screen.getByLabelText("Name 1") as HTMLInputElement).value).toBe("");
  });
});
