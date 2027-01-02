import { formatMediumDate } from "@/lib/dates/fleet-date";
import type { UnitStatus } from "@/lib/status/record-status";

// Feature 010 (FR-024, research R3): the status a unit had on a date, from its status history.
// Mirrors public.unit_status_on() in 20261101000200_unit_status_history_and_archive.sql.

export interface StatusChange {
  from_status: UnitStatus | null;
  to_status: UnitStatus;
  effective_on: string;
  changed_at: string;
}

/**
 * The latest change on or before `date`; before the first change, that change's previous status;
 * with no history, Active. A future date gets the current status, since no change is dated ahead.
 */
export function statusOn(changes: StatusChange[], date: string): UnitStatus {
  const ordered = [...changes].sort((a, b) => a.effective_on.localeCompare(b.effective_on) || a.changed_at.localeCompare(b.changed_at));
  const inEffect = ordered.filter((change) => change.effective_on <= date).at(-1);
  if (inEffect) return inEffect.to_status;
  return ordered[0]?.from_status ?? "active";
}

/** In repair and Retired units are blocked from assignments and remittances on that date (FR-026). */
export function isBlocked(status: UnitStatus) {
  return status === "in_repair" || status === "retired";
}

/** A unit appears in the daily views from its "In service from" date, inclusive (spec 038; replaces the created-date rule of FR-011a). */
export function existsOn(inServiceFrom: string, date: string) {
  return inServiceFrom <= date;
}

/** The earliest start date after `date` among the given units, or null (spec 038, empty-state hint). */
export function earliestLaterStart(units: { in_service_from: string }[], date: string) {
  const later = units.map((unit) => unit.in_service_from).filter((start) => start > date).sort();
  return later[0] ?? null;
}

/** Spec 038 (FR-010): the empty-state line when units exist but all start later; otherwise the usual text. */
export function noUnitsMessage(earliestStart: string | null, fallback: string) {
  return earliestStart ? `No units in service on this date. Earliest unit starts on ${formatMediumDate(earliestStart)}.` : fallback;
}
