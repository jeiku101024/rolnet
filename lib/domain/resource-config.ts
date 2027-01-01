import { z } from "zod";
import type { Permission } from "@/lib/permissions/roles";
import { documentTypes } from "@/lib/validation/documents";
import { isoDateSchema, positiveCentavosSchema, uuidSchema } from "@/lib/validation/common";

export interface ResourceConfig {
  table: string;
  idColumn?: string;
  readPermission?: Permission;
  writePermission?: Permission;
  ownerWrite?: boolean;
  createFields: readonly string[];
  updateFields: readonly string[];
  filterFields: readonly string[];
  sortFields: readonly string[];
  includeFields?: readonly string[];
  defaultSort: string;
  defaultAscending?: boolean;
  softDelete?: boolean;
  idempotent?: boolean;
  readOnly?: boolean;
  /** The 405 message for a read-only resource; defaults to "This resource is read only." */
  readOnlyMessage?: string;
  singleton?: boolean;
  hiddenFields?: readonly string[];
  /** Feature 026 (R8, F09): a rule per column; a value that breaks its rule is a 400 before the database sees it. */
  fieldRules?: Readonly<Record<string, z.ZodType>>;
}

const audit = ["created_at", "created_by", "updated_at", "updated_by", "deleted_at", "deleted_by"] as const;
const config = (value: ResourceConfig) => value;

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const note = (max: number) => z.string().trim().max(max).nullable();
const iso = isoDateSchema;
const uuid = uuidSchema;
const unitStatus = z.enum(["active", "in_repair", "retired"]);

const fieldRules: Record<string, Record<string, z.ZodType>> = {
  units: { name: text(1, 40), body_number: text(1, 40), plate_number: text(1, 20), make_model: text(1, 120), status: unitStatus, archived: z.boolean() },
  drivers: { full_name: text(1, 160), driver_kind: z.enum(["primary", "backup"]), license_number: text(1, 80), license_expiry_date: iso, phone: text(3, 40), address: note(500), is_active: z.boolean() },
  "mileage-readings": { unit_id: uuid, reading_date: iso, mileage: z.number().int().min(0).max(9_999_999), notes: note(1000) },
  expenses: { unit_id: uuid, category: text(1, 80), custom_category: note(80), expense_date: iso, replaced_date: iso.nullable(), amount_centavos: positiveCentavosSchema, notes: note(1000) },
  remittances: { unit_id: uuid, driver_id: uuid, service_date: iso, disposition: z.enum(["returned", "overnight_overtime", "free"]), notes: note(1000) },
  "remittance-payments": { remittance_id: uuid, paid_at: z.iso.datetime({ offset: true }), amount_centavos: positiveCentavosSchema, notes: note(500) },
  documents: {
    document_type: z.enum(documentTypes), unit_id: uuid.nullable(), driver_id: uuid.nullable(), document_number: note(120), issued_on: iso.nullable(), expires_on: iso,
    object_path: z.string().regex(/^documents\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpeg|png|webp|pdf)$/),
    mime_type: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]), size_bytes: z.number().int().positive().max(5_242_880), sha256: z.string().regex(/^[a-f0-9]{64}$/),
  },
  profiles: { display_name: text(1, 120) },
  "fleet-settings": { fleet_name: text(1, 120), timezone: text(1, 64) },
};

const rawResources: Record<string, ResourceConfig> = {
  units: config({ table: "units", ownerWrite: true, createFields: ["name", "body_number", "plate_number", "make_model", "status"], updateFields: ["name", "body_number", "plate_number", "make_model", "status", "archived"], filterFields: ["status", "archived"], sortFields: ["id", "name", "body_number", "plate_number", "created_at", "updated_at"], defaultSort: "body_number", softDelete: true }),
  drivers: config({ table: "drivers", ownerWrite: true, createFields: ["full_name", "driver_kind", "license_number", "license_expiry_date", "phone", "address", "is_active"], updateFields: ["full_name", "license_number", "license_expiry_date", "phone", "address", "is_active"], filterFields: ["driver_kind", "is_active"], sortFields: ["id", "full_name", "license_expiry_date", "created_at", "updated_at"], defaultSort: "full_name", softDelete: true }),
  assignments: config({ table: "driver_assignments", readOnly: true, createFields: [], updateFields: [], filterFields: ["unit_id", "driver_id", "assignment_type"], sortFields: ["id", "starts_on", "created_at", "updated_at"], defaultSort: "starts_on", defaultAscending: false, softDelete: true }),
  "driver-days-off": config({ table: "driver_days_off", readOnly: true, createFields: [], updateFields: [], filterFields: ["primary_assignment_id"], sortFields: ["id", "day_off_date", "created_at", "updated_at"], defaultSort: "day_off_date", defaultAscending: false, softDelete: true }),
  // Feature 010: daily driver assignments, read-only here; they are saved from the Units page.
  "unit-assignments": config({ table: "unit_assignments", readOnly: true, createFields: [], updateFields: [], filterFields: ["unit_id", "driver_id", "service_date"], sortFields: ["id", "service_date", "created_at", "updated_at"], defaultSort: "service_date", defaultAscending: false, softDelete: true }),
  "mileage-readings": config({ table: "mileage_readings", writePermission: "encode_operations", createFields: ["unit_id", "reading_date", "mileage", "notes"], updateFields: ["reading_date", "mileage", "notes"], filterFields: ["unit_id"], sortFields: ["id", "reading_date", "mileage", "created_at", "updated_at"], defaultSort: "reading_date", defaultAscending: false, softDelete: true }),
  // Feature 011: the old category list, parts and tires are read-only; costs are recorded as expenses.
  "expense-categories": config({ table: "expense_categories", readOnly: true, readOnlyMessage: "This resource is read only. Record costs as expenses.", createFields: [], updateFields: [], filterFields: ["is_system", "system_key"], sortFields: ["id", "name", "created_at", "updated_at"], defaultSort: "name", softDelete: false }),
  expenses: config({ table: "expenses", writePermission: "encode_operations", createFields: ["unit_id", "category", "custom_category", "expense_date", "replaced_date", "amount_centavos", "notes"], updateFields: ["unit_id", "category", "custom_category", "expense_date", "replaced_date", "amount_centavos", "notes"], filterFields: ["unit_id", "category", "needs_review", "source_table"], sortFields: ["id", "expense_date", "replaced_date", "amount_centavos", "created_at", "updated_at"], defaultSort: "expense_date", defaultAscending: false, softDelete: true, idempotent: true, hiddenFields: ["receipt_object_path", "receipt_sha256"] }),
  remittances: config({ table: "remittances", writePermission: "encode_operations", createFields: ["unit_id", "driver_id", "service_date", "disposition", "notes"], updateFields: ["notes"], filterFields: ["assignment_id", "unit_assignment_id", "unit_id", "driver_id", "disposition"], sortFields: ["id", "service_date", "created_at", "updated_at"], defaultSort: "service_date", defaultAscending: false, softDelete: false, idempotent: true }),
  "remittance-payments": config({ table: "remittance_payments", writePermission: "encode_operations", createFields: ["remittance_id", "paid_at", "amount_centavos", "notes"], updateFields: [], filterFields: ["remittance_id"], sortFields: ["id", "paid_at", "created_at"], defaultSort: "paid_at", defaultAscending: false, softDelete: false, idempotent: true }),
  "part-replacements": config({ table: "part_replacements", readOnly: true, readOnlyMessage: "This resource is read only. Record costs as expenses.", createFields: [], updateFields: [], filterFields: ["unit_id"], sortFields: ["id", "replaced_on", "created_at", "updated_at"], defaultSort: "replaced_on", defaultAscending: false, softDelete: false }),
  "tire-installations": config({ table: "tire_installations", readOnly: true, readOnlyMessage: "This resource is read only. Record costs as expenses.", createFields: [], updateFields: [], filterFields: ["unit_id", "position"], sortFields: ["id", "installed_on", "created_at", "updated_at"], defaultSort: "installed_on", defaultAscending: false, softDelete: false }),
  documents: config({ table: "documents", readPermission: "manage_documents", writePermission: "manage_documents", ownerWrite: true, createFields: ["document_type", "unit_id", "driver_id", "document_number", "issued_on", "expires_on", "object_path", "mime_type", "size_bytes", "sha256"], updateFields: ["document_number", "issued_on"], filterFields: ["document_type", "unit_id", "driver_id", "lifecycle_status"], sortFields: ["id", "expires_on", "created_at", "updated_at"], defaultSort: "expires_on", softDelete: true, idempotent: true, hiddenFields: ["object_path", "sha256"] }),
  profiles: config({ table: "profiles", idColumn: "user_id", readPermission: "manage_users", ownerWrite: true, createFields: [], updateFields: ["display_name"], filterFields: ["role", "account_status"], sortFields: ["user_id", "display_name", "created_at", "updated_at"], defaultSort: "display_name", softDelete: false }),
  "fleet-settings": config({ table: "fleet_settings", idColumn: "id", ownerWrite: true, singleton: true, createFields: [], updateFields: ["fleet_name", "timezone"], filterFields: [], sortFields: ["updated_at"], defaultSort: "updated_at" }),
  "audit-events": config({ table: "audit_events", idColumn: "id", readPermission: "view_audit", readOnly: true, createFields: [], updateFields: [], filterFields: ["entity_type", "entity_id", "actor_user_id", "action"], sortFields: ["id", "occurred_at"], defaultSort: "occurred_at", defaultAscending: false, hiddenFields: [] }),
};

/** Each resource with its field rules attached (feature 026). */
export const resources: Record<string, ResourceConfig> = Object.fromEntries(
  Object.entries(rawResources).map(([name, value]) => [name, fieldRules[name] ? { ...value, fieldRules: fieldRules[name] } : value]),
);

export const auditFields = audit;
