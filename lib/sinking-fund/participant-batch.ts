import { batchLimitMessage, pickDriverInsteadMessage, repeatedInListMessage, sfMessages } from "@/lib/sinking-fund/messages";

/**
 * The list behind the Add participant form (feature 033). Pure functions, so the rules are tested without rendering.
 * A driver entry is a chip: its name comes from the driver and is never editable. A name entry is a typed row.
 */

export const SF_BATCH_LIMIT = 50;

export type BatchDriver = { id: string; full_name: string };
export type BatchEntry =
  | { key: string; kind: "driver"; driverId: string; name: string }
  | { key: string; kind: "name"; name: string };

let counter = 0;
const nextKey = () => `entry-${++counter}`;

/** Names compare trimmed and case-insensitively, the same way the database does. */
export const nameKey = (name: string) => name.trim().toLowerCase();

export function addDriver(entries: BatchEntry[], driver: BatchDriver): BatchEntry[] {
  if (entries.some((entry) => entry.kind === "driver" && entry.driverId === driver.id)) return entries;
  if (entries.length >= SF_BATCH_LIMIT) return entries;
  return [...entries, { key: nextKey(), kind: "driver", driverId: driver.id, name: driver.full_name }];
}

/** Every driver not already in the list, up to the limit; `leftOut` counts the ones that did not fit. */
export function addAllDrivers(entries: BatchEntry[], drivers: BatchDriver[]): { entries: BatchEntry[]; leftOut: number } {
  const listed = new Set(entries.flatMap((entry) => entry.kind === "driver" ? [entry.driverId] : []));
  const missing = drivers.filter((driver) => !listed.has(driver.id));
  const room = Math.max(0, SF_BATCH_LIMIT - entries.length);
  const added = missing.slice(0, room).map((driver): BatchEntry => ({ key: nextKey(), kind: "driver", driverId: driver.id, name: driver.full_name }));
  return { entries: [...entries, ...added], leftOut: missing.length - added.length };
}

export function removeEntry(entries: BatchEntry[], key: string): BatchEntry[] {
  return entries.filter((entry) => entry.key !== key);
}

export function addNameRow(entries: BatchEntry[]): BatchEntry[] {
  if (entries.length >= SF_BATCH_LIMIT) return entries;
  return [...entries, { key: nextKey(), kind: "name", name: "" }];
}

export function setName(entries: BatchEntry[], key: string, name: string): BatchEntry[] {
  return entries.map((entry) => entry.key === key && entry.kind === "name" ? { ...entry, name } : entry);
}

export type BatchCheck = {
  /** The entries that will be saved: empty name rows dropped, typed names trimmed. */
  entries: BatchEntry[];
  /** A message per entry key. */
  errors: Record<string, string>;
  /** A message for the whole list (nothing to save, or too many). */
  listError?: string;
};

/**
 * `drivers` is every driver who is not yet a participant: a typed name that matches one of them is refused, whether
 * or not that driver is already in the list, so the person is never added unlinked by mistake.
 */
export function validateBatch(entries: BatchEntry[], drivers: BatchDriver[]): BatchCheck {
  const kept = entries
    .filter((entry) => entry.kind === "driver" || entry.name.trim() !== "")
    .map((entry): BatchEntry => entry.kind === "name" ? { ...entry, name: entry.name.trim() } : entry);
  if (kept.length === 0) return { entries: kept, errors: {}, listError: sfMessages.noEntries };

  const errors: Record<string, string> = {};
  const driverNames = new Set(drivers.map((driver) => nameKey(driver.full_name)));
  const seenDriverNames = new Set<string>();
  const seenNames = new Set<string>();
  for (const entry of kept) {
    const key = nameKey(entry.name);
    if (entry.kind === "driver") {
      if (seenDriverNames.has(key)) errors[entry.key] = `Two drivers are named ${entry.name}. Rename one in Drivers first.`;
      else if (seenNames.has(key)) errors[entry.key] = repeatedInListMessage(entry.name);
      seenDriverNames.add(key);
    } else if (driverNames.has(key)) {
      errors[entry.key] = pickDriverInsteadMessage(entry.name);
    } else if (seenNames.has(key)) {
      errors[entry.key] = repeatedInListMessage(entry.name);
    }
    seenNames.add(key);
  }
  const listError = kept.length > SF_BATCH_LIMIT ? batchLimitMessage(kept.length - SF_BATCH_LIMIT) : undefined;
  return { entries: kept, errors, listError };
}

/** The Server Action input for the entries that passed validation. */
export function toPayload(entries: BatchEntry[]) {
  return { entries: entries.map((entry) => entry.kind === "driver" ? { driverId: entry.driverId } : { name: entry.name }) };
}

export function saveLabel(count: number) {
  return count <= 1 ? "Save participant" : `Save ${count} participants`;
}

/** The entry a server message is about: the one whose name the message contains (the last match, as repeats are flagged on the later row). */
export function entryForMessage(entries: BatchEntry[], message: string): string | undefined {
  const text = message.toLowerCase();
  const hits = entries.filter((entry) => entry.name.trim() !== "" && text.includes(nameKey(entry.name)));
  return hits.length ? hits[hits.length - 1].key : undefined;
}
