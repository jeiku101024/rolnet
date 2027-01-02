"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/guards";
import { unitArchiveSchema, unitDetailsSchema, unitIdSchema, unitSchema, unitStatusSchema, unitsInServiceFromSchema } from "@/lib/validation/units";
import { unitStatusLabel, type UnitStatus } from "@/lib/status/record-status";
import { ActionError } from "@/lib/actions/errors";
import { run } from "@/lib/actions/run";
import { fleetToday } from "@/lib/dates/fleet-date";
import { demoMode } from "@/lib/demo/mode";
import { loadArchiveSummary } from "@/lib/units/archive-summary";
import { refuseInDemo } from "@/lib/demo/guard";
import { uuidSchema } from "@/lib/validation/common";

const labels = { inServiceFrom: "in service from date", name: "unit name", bodyNumber: "body number", plateNumber: "plate number", makeModel: "motorcycle", status: "status" };

export async function createUnit(input: unknown) {
  return run("Could not save the unit. Check the details and try again.", async () => {
    refuseInDemo();
    await requirePermission("manage_master_data");
    const value = unitSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("units").insert({ name: value.name, body_number: value.bodyNumber, plate_number: value.plateNumber, make_model: value.makeModel, status: value.status, in_service_from: value.inServiceFrom ?? fleetToday() }).select("id").single();
    if (error) throw error;
    revalidatePath("/units");
    return { id: data.id as string };
  }, labels);
}

/** Edits a unit's details. The status is changed only through setUnitStatus. */
export async function updateUnit(id: string, input: unknown) {
  return run("Could not update the unit. Reload the page and try again.", async () => {
    refuseInDemo();
    uuidSchema.parse(id);
    await requirePermission("manage_master_data");
    const value = unitDetailsSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("units").update({ name: value.name, body_number: value.bodyNumber, plate_number: value.plateNumber, make_model: value.makeModel, ...(value.inServiceFrom ? { in_service_from: value.inServiceFrom } : {}) }).eq("id", id).eq("updated_at", value.expectedUpdatedAt).is("deleted_at", null).select("id").maybeSingle();
    if (error) throw error;
    if (!data) throw new ActionError("STALE_RECORD", "This unit was changed by someone else. Reload the page to see the latest details.");
    revalidatePath("/units");
    revalidatePath(`/units/${id}`);
    revalidatePath("/remittances");
    return { id: data.id as string };
  }, labels);
}

/**
 * Sets a unit's status (feature 005). The update only applies while the unit still has the status
 * the screen showed, so a change from a stale view is refused; a retry of a change that already
 * went through, or picking the current status again, succeeds without writing.
 */
export async function setUnitStatus(input: unknown) {
  return run("Could not change the unit's status. Reload the page and try again.", async () => {
    refuseInDemo();
    await requirePermission("manage_master_data");
    const value = unitStatusSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const read = async () => {
      const { data, error } = await supabase.from("units").select("id, status, updated_at").eq("id", value.id).is("deleted_at", null).maybeSingle();
      if (error) throw error;
      if (!data) throw new ActionError("NOT_FOUND", "This unit was not found or has been archived. Reload the page.");
      return data as { id: string; status: UnitStatus; updated_at: string };
    };
    const current = await read();
    let row = current;
    if (current.status !== value.status) {
      const { data, error } = await supabase.from("units").update({ status: value.status }).eq("id", value.id).eq("status", value.expectedStatus).is("deleted_at", null).select("id, status, updated_at").maybeSingle();
      if (error) throw error;
      if (data) row = data as typeof current;
      else {
        row = await read();
        if (row.status !== value.status) throw new ActionError("STALE_RECORD", `This unit was changed by someone else. It is now ${unitStatusLabel(row.status)}.`);
      }
      revalidatePath("/units");
      revalidatePath(`/units/${value.id}`);
      revalidatePath("/remittances");
    }
    return { id: row.id, status: row.status, updatedAt: row.updated_at };
  });
}

/**
 * Feature 010: archives a unit instead of deleting it (FR-032, FR-035). Nothing is removed; the
 * database releases its assignments dated today or later that have no remittance (FR-029).
 */
export async function archiveUnit(input: unknown) {
  return setArchived(input, true);
}

/** Feature 010: brings an archived unit back (FR-037). Released assignments are not restored. */
export async function restoreUnit(input: unknown) {
  return setArchived(input, false);
}

async function setArchived(input: unknown, archived: boolean) {
  return run(`Could not ${archived ? "archive" : "restore"} the unit. Reload the page and try again.`, async () => {
    refuseInDemo();
    await requirePermission("manage_master_data");
    const value = unitArchiveSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("units").update({ archived }).eq("id", value.id).eq("archived", !archived).eq("updated_at", value.expectedUpdatedAt).is("deleted_at", null).select("id").maybeSingle();
    if (error) throw error;
    if (!data) throw new ActionError("STALE_RECORD", "This unit was changed by someone else. Reload the page.");
    revalidatePath("/units");
    revalidatePath(`/units/${value.id}`);
    revalidatePath("/remittances");
    return { id: data.id as string };
  });
}

/** Feature 010: what is tied to a unit, for the archive confirmation (FR-033). */
export async function archiveSummary(input: unknown) {
  return run("Could not load the unit's records. Reload the page and try again.", async () => {
    await requirePermission("manage_master_data");
    const { id } = unitIdSchema.parse(input);
    return loadArchiveSummary(demoMode ? null : await createSupabaseServerClient(), id, fleetToday());
  });
}

/**
 * Spec 038: one-time bulk action. Sets one "In service from" date on every non-archived unit, or only
 * previews it (apply false). Units with a record before the date are skipped and listed. Owner only;
 * the database checks the caller again.
 */
export async function setAllUnitsInServiceFrom(input: unknown) {
  return run("Could not set the start dates. Reload the page and try again.", async () => {
    refuseInDemo();
    await requirePermission("manage_master_data");
    const value = unitsInServiceFromSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("set_units_in_service_from", { p_date: value.date, p_apply: value.apply });
    if (error) throw error;
    const result = data as { changed: number; unchanged: number; skipped: { unit_id: string; name: string; earliest_record: string }[] };
    if (value.apply) {
      revalidatePath("/units");
      revalidatePath("/remittances");
    }
    return { changed: result.changed, unchanged: result.unchanged, skipped: result.skipped.map((row) => ({ unitId: row.unit_id, name: row.name, earliestRecord: row.earliest_record })) };
  }, labels);
}
