import { z } from "zod";
import { isoDateSchema } from "@/lib/validation/common";

export const unitSchema = z.object({
  name: z.string().trim().min(1).max(40),
  bodyNumber: z.string().trim().min(1).max(40),
  plateNumber: z.string().trim().min(1).max(20),
  makeModel: z.string().trim().min(1).max(120),
  status: z.enum(["active", "in_repair", "retired"]),
  /** Spec 038: the first day the unit operates (YYYY-MM-DD). Omitted on create means today. */
  inServiceFrom: isoDateSchema.optional(),
});

const unitStatus = z.enum(["active", "in_repair", "retired"]);

/** Status change from a list or the unit page; expectedStatus is the status the screen showed. */
export const unitStatusSchema = z.object({ id: z.uuid(), status: unitStatus, expectedStatus: unitStatus });

/** Edit-details form: everything but the status, plus the version the form was loaded with. */
export const unitDetailsSchema = unitSchema.omit({ status: true }).extend({ expectedUpdatedAt: z.iso.datetime({ offset: true }) });

/** Feature 010: archive or restore, from the version the list showed. */
export const unitArchiveSchema = z.object({ id: z.uuid(), expectedUpdatedAt: z.iso.datetime({ offset: true }) });

/** Spec 038: one-time bulk start date; apply=false only previews. */
export const unitsInServiceFromSchema = z.object({ date: isoDateSchema, apply: z.boolean() });

export const unitIdSchema = z.object({ id: z.uuid() });

export const mileageSchema = z.object({
  unitId: z.string().uuid(),
  readingDate: isoDateSchema,
  mileage: z.number().int().nonnegative(),
  notes: z.string().max(500).optional(),
  expectedUpdatedAt: z.iso.datetime({ offset: true }).optional(),
});
