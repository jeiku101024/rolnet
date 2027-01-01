import { z } from "zod";
import { centavosSchema, positiveCentavosSchema, isoDateSchema } from "@/lib/validation/common";

// Feature 010: a remittance is recorded under the unit's saved assignment for its date; the
// database links it and checks the driver matches (validate_remittance).
export const remittanceSchema = z.object({
  unitId: z.string().uuid(),
  driverId: z.string().uuid(),
  serviceDate: isoDateSchema,
  disposition: z.enum(["returned", "overnight_overtime", "free"]),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().uuid(),
});

export const paymentSchema = z.object({
  remittanceId: z.string().uuid(),
  paidAt: z.string().datetime({ offset: true }).optional(),
  amountCentavos: positiveCentavosSchema,
  notes: z.string().max(500).optional(),
  idempotencyKey: z.string().uuid(),
});

export const remittanceNotesSchema = z.object({
  remittanceId: z.string().uuid(),
  notes: z.string().max(1000),
  expectedUpdatedAt: z.string().datetime({ offset: true }).optional(),
});

const isoDate = isoDateSchema;

/** Feature 008: saving an unrecorded Daily view card (contracts/daily-actions.md). */
export const dailyRemittanceSchema = z.object({
  unitId: z.string().uuid(),
  driverId: z.string().uuid(),
  serviceDate: isoDate,
  disposition: z.enum(["returned", "overnight_overtime", "free"]),
  notes: z.string().max(1000).optional(),
  paymentCentavos: centavosSchema.optional(),
  remittanceKey: z.string().uuid(),
  paymentKey: z.string().uuid(),
});

/** Feature 008: saving an edited, saved Daily view card. The disposition is never an input (FR-026). */
export const editDailyRemittanceSchema = z.object({
  remittanceId: z.string().uuid(),
  expectedUpdatedAt: z.string().datetime({ offset: true }),
  notes: z.string().max(1000),
  targetPaymentCentavos: centavosSchema,
  reason: z.string().trim().min(3).max(500).optional(),
  paymentKey: z.string().uuid(),
});
