import { z } from "zod";
import { MAX_CENTAVOS } from "@/lib/money/centavos";

export const uuidSchema = z.uuid();
/** A real calendar date (rejects 2026-02-31), "YYYY-MM-DD". Feature 026 (R8). */
export const isoDateSchema = z.iso.date("Enter a date.");
export const dateSchema = isoDateSchema;
export const idempotencyKeySchema = uuidSchema;
/** Whole centavos from 0 up to the same ceiling the forms enforce (₱9,999,999.99). Feature 026 (R8). */
export const centavosSchema = z.number().int("Enter a peso amount such as 180 or 180.50.").min(0).max(MAX_CENTAVOS, "This amount is too large. Check the number of digits.");
/** Same, but more than ₱0.00. */
export const positiveCentavosSchema = centavosSchema.min(1, "Enter an amount greater than ₱0.00.");
export const auditFieldsSchema = z.object({
  expectedUpdatedAt: z.string().datetime({ offset: true }).optional(),
});
