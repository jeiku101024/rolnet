import { describe, expect, it } from "vitest";
import {
  SF_BATCH_LIMIT, addAllDrivers, addDriver, addNameRow, entryForMessage, removeEntry, saveLabel, setName, toPayload, validateBatch,
  type BatchDriver, type BatchEntry,
} from "@/lib/sinking-fund/participant-batch";

const ana: BatchDriver = { id: "00000000-0000-4000-8000-0000000000a1", full_name: "Ana Reyes" };
const ben: BatchDriver = { id: "00000000-0000-4000-8000-0000000000b2", full_name: "Ben Cruz" };
const drivers = [ana, ben];

const typed = (entries: BatchEntry[], name: string) => {
  const withRow = addNameRow(entries);
  return setName(withRow, withRow[withRow.length - 1].key, name);
};

describe("participant batch list (feature 033)", () => {
  it("adds a driver once and never twice", () => {
    const once = addDriver([], ana);
    expect(once).toHaveLength(1);
    expect(addDriver(once, ana)).toHaveLength(1);
  });

  it("add all drivers skips the ones already listed", () => {
    const { entries, leftOut } = addAllDrivers(addDriver([], ana), drivers);
    expect(entries.map((entry) => entry.name)).toEqual(["Ana Reyes", "Ben Cruz"]);
    expect(leftOut).toBe(0);
  });

  it("add all drivers stops at the limit and reports how many were left out", () => {
    const many = Array.from({ length: 55 }, (_, index): BatchDriver => ({ id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`, full_name: `Driver ${index}` }));
    const { entries, leftOut } = addAllDrivers([], many);
    expect(entries).toHaveLength(SF_BATCH_LIMIT);
    expect(leftOut).toBe(5);
    expect(addDriver(entries, ana)).toHaveLength(SF_BATCH_LIMIT);
    expect(addNameRow(entries)).toHaveLength(SF_BATCH_LIMIT);
  });

  it("removing a chip removes the entry completely", () => {
    const list = typed(addDriver(addDriver([], ana), ben), "Carla");
    const next = removeEntry(list, list[0].key);
    expect(next.map((entry) => entry.name)).toEqual(["Ben Cruz", "Carla"]);
  });

  it("ignores empty name rows and trims typed names", () => {
    const list = typed(typed(addNameRow([]), "  Carla  "), "   ");
    const check = validateBatch(list, drivers);
    expect(check.entries.map((entry) => entry.name)).toEqual(["Carla"]);
    expect(check.errors).toEqual({});
  });

  it("asks for at least one name when everything is empty", () => {
    expect(validateBatch(addNameRow([]), drivers).listError).toBe("Add at least one person.");
    expect(validateBatch([], drivers).listError).toBe("Add at least one person.");
  });

  it("a driver chip alone is a valid list", () => {
    const check = validateBatch(addDriver([], ana), drivers);
    expect(check.listError).toBeUndefined();
    expect(check.errors).toEqual({});
  });

  it("flags a repeat typed name, case-insensitively, on the later row", () => {
    const list = typed(typed([], "Carla"), "carla ");
    const check = validateBatch(list, drivers);
    expect(check.errors[list[1].key]).toBe("carla appears more than once in the list.");
    expect(check.errors[list[0].key]).toBeUndefined();
  });

  it("flags a typed name equal to an available driver, whether or not the driver is listed", () => {
    const alone = typed([], "ana reyes");
    expect(validateBatch(alone, drivers).errors[alone[0].key]).toBe("Pick ana reyes from the driver list instead.");
    const withChip = typed(addDriver([], ana), "Ana Reyes");
    expect(validateBatch(withChip, drivers).errors[withChip[1].key]).toBe("Pick Ana Reyes from the driver list instead.");
  });

  it("flags two different drivers with the same name", () => {
    const twin = { id: "00000000-0000-4000-8000-0000000000c3", full_name: "ana reyes" };
    const list = addDriver(addDriver([], ana), twin);
    expect(validateBatch(list, [ana, twin]).errors[list[1].key]).toBe("Two drivers are named ana reyes. Rename one in Drivers first.");
  });

  it("builds the action input: driver ids for chips, names for typed rows", () => {
    const list = typed(addDriver([], ana), "Carla");
    expect(toPayload(validateBatch(list, drivers).entries)).toEqual({ entries: [{ driverId: ana.id }, { name: "Carla" }] });
  });

  it("labels the save button with the count", () => {
    expect(saveLabel(0)).toBe("Save participant");
    expect(saveLabel(1)).toBe("Save participant");
    expect(saveLabel(5)).toBe("Save 5 participants");
  });

  it("finds the row a server message is about", () => {
    const list = typed(addDriver([], ana), "Carla");
    expect(entryForMessage(list, "A participant named Carla already exists.")).toBe(list[1].key);
    expect(entryForMessage(list, "Ana Reyes is already a participant.")).toBe(list[0].key);
    expect(entryForMessage(list, "Something else went wrong.")).toBeUndefined();
  });
});
