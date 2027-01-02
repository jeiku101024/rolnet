import { addDays, fleetToday } from "@/lib/dates/fleet-date";
import type { ExpenseCategory } from "@/lib/expenses/categories";

/**
 * Feature 026 (R2, FR-010): demo mode turns every visitor into the owner, so it must never run against
 * a real project in production. It is ignored when this is a production build that points at a
 * Supabase URL that is not local. (`pnpm build:vinext` also refuses to build with the flag on.)
 */
export function resolveDemoMode(env: { flag?: string; nodeEnv?: string; supabaseUrl?: string }) {
  if (env.flag !== "true") return false;
  const url = env.supabaseUrl?.trim();
  if (env.nodeEnv === "production" && url && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(url)) {
    console.warn("NEXT_PUBLIC_DEMO_MODE is ignored: this is a production build with a real Supabase URL.");
    return false;
  }
  return true;
}

export const demoMode = resolveDemoMode({
  flag: process.env.NEXT_PUBLIC_DEMO_MODE,
  nodeEnv: process.env.NODE_ENV,
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
});
export const demoMasterEmail = process.env.DEMO_MASTER_EMAIL || "owner@demo.local";
export const demoMasterPassword = process.env.DEMO_MASTER_PASSWORD || "demo1234";

// Feature 006: enough demo rows that lists span several pages and every dashboard panel has data.
const today = fleetToday();
const pad = (value: number, size = 2) => String(value).padStart(size, "0");
const demoId = (group: number, index: number) => `00000000-0000-4000-8000-${pad(group, 4)}${pad(index, 8)}`;

const extraUnitModels = ["Honda TMX", "Yamaha YTX", "Suzuki Raider", "Kawasaki Barako"];
const demoUnitRows = [
  { id: "00000000-0000-4000-8000-000000000001", name: "ROLNET-1", body_number: "T-001", plate_number: "ABC-1234", make_model: "Honda TMX", status: "active", current_mileage: 18240 },
  { id: "00000000-0000-4000-8000-000000000002", name: "ROLNET-2", body_number: "T-002", plate_number: "ABC-1235", make_model: "Yamaha YTX", status: "in_repair", current_mileage: 24110 },
  ...Array.from({ length: 10 }, (_, index) => ({ id: demoId(1, index + 3), name: `ROLNET-${index + 3}`, body_number: `T-${pad(index + 3, 3)}`, plate_number: `ABC-${1236 + index}`, make_model: extraUnitModels[index % extraUnitModels.length], status: index === 4 ? "in_repair" : index === 9 ? "retired" : "active", current_mileage: 15000 + index * 1375 })),
];
// Feature 010: every demo unit was added 60 days ago; ROLNET-12 (retired) is also archived.
export const demoUnits = demoUnitRows.map((unit) => ({
  ...unit,
  created_at: `${addDays(today, -60)}T00:00:00Z`,
  in_service_from: addDays(today, -60),
  archived: unit.name === "ROLNET-12",
  archived_at: unit.name === "ROLNET-12" ? `${addDays(today, -5)}T08:00:00Z` : null as string | null,
}));

const extraDriverNames = ["Maria Reyes", "Jose Garcia", "Ana Bautista", "Ramon Cruz", "Liza Mendoza", "Carlo Villanueva", "Nestor Aquino", "Rosa Lim", "Danilo Ramos", "Grace Torres", "Arnel Flores", "Vilma Castro", "Rey Navarro"];
const demoDriverRows = [
  { id: "00000000-0000-4000-8000-000000000011", full_name: "Juan Dela Cruz", driver_kind: "primary", license_number: "N01-23-456789", license_expiry_date: "2027-06-30", phone: "09171234567", is_active: true },
  { id: "00000000-0000-4000-8000-000000000012", full_name: "Pedro Santos", driver_kind: "backup", license_number: "N01-23-456790", license_expiry_date: "2027-03-15", phone: "09181234567", is_active: true },
  ...extraDriverNames.map((full_name, index) => ({ id: demoId(2, index + 13), full_name, driver_kind: index < 2 ? "backup" : "primary", license_number: `N01-23-${456791 + index}`, license_expiry_date: addDays(today, 90 + index * 30), phone: `0917${pad(2000000 + index, 7)}`, is_active: index !== 12 })),
];
// Feature 012: profile details (notes, date joined) and a timestamp for optimistic edits.
const demoDriverNotes: Record<string, string> = { "Juan Dela Cruz": "Prefers the morning shift.", "Pedro Santos": "Lives near the terminal; available on short notice." };
export const demoDrivers = demoDriverRows.map((driver, index) => ({
  ...driver,
  address: null as string | null,
  notes: demoDriverNotes[driver.full_name] ?? null as string | null,
  created_at: `${addDays(today, -120 + index)}T08:00:00Z`,
  updated_at: `${addDays(today, -30)}T08:00:00Z`,
}));

// Feature 007: the eight active primary drivers, one per unit ROLNET-1 to ROLNET-8.
const demoPrimaryDrivers = demoDrivers.filter((driver) => driver.driver_kind === "primary" && driver.is_active).slice(0, 8);

// Feature 010: daily assignments for the last 7 days and today. Each active unit keeps its primary
// driver, except ROLNET-3, which Pedro Santos (a backup driver) drives today. ROLNET-2 and ROLNET-7
// are in repair (no assignments while blocked); ROLNET-8 to ROLNET-11 are unassigned today, so
// their drivers are free in the dropdowns. Nothing is saved for future dates (they show pre-fill).
const demoDailyUnits = [0, 2, 3, 4, 5];
export const demoUnitAssignmentsDaily = Array.from({ length: 8 }, (_, back) => addDays(today, back - 7)).flatMap((date, dayIndex) =>
  demoDailyUnits.map((unitIndex, slot) => {
    const coveredToday = date === today && unitIndex === 2;
    const driver = coveredToday ? demoDrivers[1] : demoPrimaryDrivers[unitIndex];
    return { id: demoId(8, dayIndex * 10 + slot + 1), unit_id: demoUnits[unitIndex].id, driver_id: driver.id, service_date: date, notes: coveredToday ? "Covering today" : null as string | null, updated_at: `${date}T07:00:00Z`, driverName: driver.full_name, driverKind: driver.driver_kind as "primary" | "backup" };
  }));

// Feature 012: absences relative to today. Absent drivers have no assignment on covered dates.
// Ramon Cruz: day-off today. Rosa Lim: leave with an end date covering today. Danilo Ramos: open-ended
// for 16 days (amber). Arnel Flores: open-ended for 31 days, checked 4 days ago (snoozed). Juan Dela
// Cruz: day-off in 2 days. Maria Reyes: leave in 4 to 8 days. Ana Bautista: a cancelled day-off.
// Grace Torres: a completed leave.
const demoDriverByName = (name: string) => demoDrivers.find((driver) => driver.full_name === name)!;
type DemoAbsence = { id: string; driver_id: string; absence_type: "day_off" | "on_leave"; start_date: string; end_date: string | null; reason: "sick" | "vacation" | "family_emergency" | "personal" | "other"; note: string | null; cancelled_at: string | null; ended_early_on: string | null; snoozed_until: string | null; updated_at: string };
const demoAbsence = (index: number, name: string, row: Omit<DemoAbsence, "id" | "driver_id" | "note" | "cancelled_at" | "ended_early_on" | "snoozed_until" | "updated_at"> & Partial<DemoAbsence>): DemoAbsence =>
  ({ id: demoId(12, index), driver_id: demoDriverByName(name).id, note: null, cancelled_at: null, ended_early_on: null, snoozed_until: null, updated_at: `${addDays(today, -1)}T08:00:00Z`, ...row });
export const demoDriverAbsences: DemoAbsence[] = [
  demoAbsence(1, "Ramon Cruz", { absence_type: "day_off", start_date: today, end_date: today, reason: "sick", note: "Fever, texted at 6 AM" }),
  demoAbsence(2, "Rosa Lim", { absence_type: "on_leave", start_date: addDays(today, -2), end_date: addDays(today, 3), reason: "vacation" }),
  demoAbsence(3, "Danilo Ramos", { absence_type: "on_leave", start_date: addDays(today, -16), end_date: null, reason: "family_emergency" }),
  demoAbsence(4, "Arnel Flores", { absence_type: "on_leave", start_date: addDays(today, -31), end_date: null, reason: "personal", snoozed_until: addDays(today, 3) }),
  demoAbsence(5, "Juan Dela Cruz", { absence_type: "day_off", start_date: addDays(today, 2), end_date: addDays(today, 2), reason: "personal" }),
  demoAbsence(6, "Maria Reyes", { absence_type: "on_leave", start_date: addDays(today, 4), end_date: addDays(today, 8), reason: "vacation", note: "Going home to the province" }),
  demoAbsence(7, "Ana Bautista", { absence_type: "day_off", start_date: addDays(today, 5), end_date: addDays(today, 5), reason: "other", cancelled_at: `${addDays(today, -1)}T09:00:00Z` }),
  demoAbsence(8, "Grace Torres", { absence_type: "on_leave", start_date: addDays(today, -10), end_date: addDays(today, -8), reason: "sick" }),
];
export const demoAbsenceConfirmations = [
  { id: demoId(13, 1), absence_id: demoDriverAbsences[3].id, confirmed_by: "demo-owner", confirmed_at: `${addDays(today, -4)}T09:00:00Z` },
];
/** Feature 012: role history. Pedro Santos moved to Backup 10 days ago; Carlo Villanueva to Primary 20 days ago. */
export const demoRoleChanges = [
  { id: demoId(14, 1), driver_id: demoDriverByName("Pedro Santos").id, from_role: "primary" as const, to_role: "backup" as const, changed_by: "demo-owner", changed_at: `${addDays(today, -10)}T01:00:00Z` },
  { id: demoId(14, 2), driver_id: demoDriverByName("Carlo Villanueva").id, from_role: "backup" as const, to_role: "primary" as const, changed_by: "demo-owner", changed_at: `${addDays(today, -20)}T01:00:00Z` },
];
export const demoStaleSettings = { amber: 14, red: 30, snooze: 7 };

/** Feature 010: status history. ROLNET-2 went into repair 9 days ago, ROLNET-7 3 days ago, ROLNET-12 retired 20 days ago. */
export const demoUnitStatusChanges = [
  { unit_id: demoUnits[1].id, from_status: "active", to_status: "in_repair", effective_on: addDays(today, -9), changed_at: `${addDays(today, -9)}T02:00:00Z`, changed_by: null as string | null },
  { unit_id: demoUnits[6].id, from_status: "active", to_status: "in_repair", effective_on: addDays(today, -3), changed_at: `${addDays(today, -3)}T02:00:00Z`, changed_by: null as string | null },
  { unit_id: demoUnits[11].id, from_status: "active", to_status: "retired", effective_on: addDays(today, -20), changed_at: `${addDays(today, -20)}T02:00:00Z`, changed_by: null as string | null },
] as const;

// Feature 011: fixed categories. Main categories carry a date replaced; Others carry a typed name.
// Two rows were moved from the old maintenance records (one ₱0, marked for review).
type DemoExpense = { id: string; unit_id: string; category: ExpenseCategory; custom_category: string | null; replaced_date: string | null; expense_date: string; amount_centavos: number; notes: string | null; needs_review: boolean; source_table: string | null; updated_at: string; receipt_object_path: string | null; units: { body_number: string; plate_number: string; name: string }[] };
const demoExpenseUnit = (index: number) => [{ body_number: demoUnits[index].body_number, plate_number: demoUnits[index].plate_number, name: demoUnits[index].name }];
const demoMainCycle: ExpenseCategory[] = ["rear_tire", "chain", "battery", "engine_sprocket", "rear_sprocket", "front_tire", "change_oil"];
const demoOthersCycle = ["Fuel", "Brake pads", "Registration", "Fuel"];
function demoExpense(row: Pick<DemoExpense, "id" | "unit_id" | "category" | "expense_date" | "amount_centavos" | "notes" | "receipt_object_path"> & Partial<DemoExpense>, unitIndex: number): DemoExpense {
  const others = row.category === "others";
  return { custom_category: null, replaced_date: others ? null : row.expense_date, needs_review: false, source_table: null, updated_at: `${row.expense_date}T08:00:00Z`, units: demoExpenseUnit(unitIndex), ...row };
}

export const demoExpenses: DemoExpense[] = [
  demoExpense({ id: "00000000-0000-4000-8000-000000000041", unit_id: demoUnits[0].id, category: "change_oil", expense_date: addDays(today, -1), amount_centavos: 185000, notes: "Monthly tune-up", receipt_object_path: null }, 0),
  ...Array.from({ length: 11 }, (_, index) => {
    const category: ExpenseCategory = index < 7 ? demoMainCycle[index] : "others";
    return demoExpense({ id: demoId(4, index + 2), unit_id: demoUnits[index % 4].id, category, custom_category: category === "others" ? demoOthersCycle[index - 7] : null, expense_date: addDays(today, -(index + 2)), amount_centavos: 25000 + index * 5000, notes: index % 2 ? "Paid at the shop on the highway" : "", receipt_object_path: index % 3 ? "demo" : null }, index % 4);
  }),
  // Feature 009: older registration fees so every week of the demo reports has an expense.
  ...[14, 19, 24, 29].map((daysAgo, index) => demoExpense({ id: demoId(4, index + 20), unit_id: demoUnits[3].id, category: "others", custom_category: "Registration", expense_date: addDays(today, -daysAgo), amount_centavos: 15000, notes: "", receipt_object_path: null }, 3)),
  // Feature 011: moved from the old maintenance records.
  demoExpense({ id: demoId(4, 30), unit_id: demoUnits[3].id, category: "rear_tire", expense_date: addDays(today, -35), amount_centavos: 110000, notes: "Rear left · Dunlop · 16000 km", receipt_object_path: null, source_table: "tire_installations" }, 3),
  demoExpense({ id: demoId(4, 31), unit_id: demoUnits[4].id, category: "others", custom_category: "Brake shoes", expense_date: addDays(today, -40), amount_centavos: 0, notes: "Next due 17500 km", receipt_object_path: null, needs_review: true, source_table: "part_replacements" }, 4),
];

export const demoRemittances = Array.from({ length: 30 }, (_, index) => {
  const unit = demoUnits[index % 3];
  const driver = demoDrivers[index % 4];
  // Feature 031: one Free day (rental, allowance and deposit 0, no payment).
  const free = index === 12;
  const due = free ? 0 : index % 5 === 0 ? 30000 : 18000;
  // Feature 009: one unpaid record (deposit −₱40.00) for the List view and reports.
  const paid = index === 22 ? 0 : index % 7 === 3 ? due - 8000 : due;
  return { id: index === 0 ? "00000000-0000-4000-8000-000000000051" : demoId(5, index + 1), service_date: addDays(today, -index), disposition: free ? "free" : due === 30000 ? "overnight_overtime" : "returned", amount_due_centavos: due, notes: "", updated_at: `${addDays(today, -index)}T08:00:00Z`, units: [{ body_number: unit.body_number }], drivers: [{ full_name: driver.full_name }], allowance_centavos: free ? 0 : 4000, deposit_centavos: paid - (free ? 0 : 4000), remittance_payments: paid ? [{ amount_centavos: paid }] : [], unit_id: unit.id, driver_id: driver.id };
});

// Feature 013: current versions (the shape the dashboard and profile pages read). ROLNET-11 has no
// documents (an empty folder); an inactive driver (Rey Navarro) keeps a license.
export type DemoDocument = { id: string; document_type: string; document_number: string | null; issued_on: string | null; expires_on: string; object_path: string; mime_type: string; file_name: string | null; lifecycle_status: string; unit_id: string | null; driver_id: string | null; created_at: string; superseded_at: string | null; reverted_at: string | null; reverted_by: string | null; purge_after: string | null; file_deleted_at: string | null };
const demoDoc = (row: Pick<DemoDocument, "id" | "document_type" | "document_number" | "expires_on" | "unit_id" | "driver_id" | "created_at"> & Partial<DemoDocument>): DemoDocument => ({
  issued_on: null, object_path: "demo", mime_type: "application/pdf", file_name: null, lifecycle_status: "current", superseded_at: null, reverted_at: null, reverted_by: null, purge_after: null, file_deleted_at: null, ...row,
});
const demoRey = demoDrivers[demoDrivers.length - 1];
export const demoDocuments: DemoDocument[] = [
  demoDoc({ id: "00000000-0000-4000-8000-000000000061", document_type: "insurance", document_number: "INS-0001", expires_on: addDays(today, 10), unit_id: demoUnits[0].id, driver_id: null, created_at: `${addDays(today, -40)}T08:00:00Z`, file_name: "insurance-rolnet-1-2025.pdf" }),
  demoDoc({ id: demoId(6, 2), document_type: "or_cr", document_number: "ORCR-0002", expires_on: addDays(today, -3), unit_id: demoUnits[1].id, driver_id: null, created_at: `${addDays(today, -30)}T08:00:00Z`, file_name: "orcr-rolnet-2.jpg", mime_type: "image/jpeg" }),
  demoDoc({ id: demoId(6, 3), document_type: "mtop_franchise", document_number: "MTOP-0003", expires_on: addDays(today, 2), unit_id: demoUnits[2].id, driver_id: null, created_at: `${addDays(today, -20)}T08:00:00Z`, file_name: "mtop-rolnet-3.pdf" }),
  demoDoc({ id: demoId(6, 4), document_type: "driver_license", document_number: "N01-23-456790", expires_on: addDays(today, 25), unit_id: null, driver_id: demoDrivers[1].id, created_at: `${addDays(today, -10)}T08:00:00Z`, file_name: "license-pedro.jpg", mime_type: "image/jpeg" }),
  ...Array.from({ length: 7 }, (_, index) => demoDoc({ id: demoId(6, index + 5), document_type: index % 2 ? "insurance" : "or_cr", document_number: `DOC-${pad(index + 5, 4)}`, expires_on: addDays(today, 120 + index * 15), unit_id: demoUnits[index + 3].id, driver_id: null, created_at: `${addDays(today, -60 - index)}T08:00:00Z` })),
  demoDoc({ id: demoId(6, 12), document_type: "driver_license", document_number: "N01-23-456789", expires_on: "2027-06-30", unit_id: null, driver_id: demoDrivers[0].id, created_at: `${addDays(today, -90)}T08:00:00Z`, file_name: "license-juan.pdf" }),
  demoDoc({ id: demoId(6, 13), document_type: "driver_license", document_number: demoRey.license_number, expires_on: demoRey.license_expiry_date, unit_id: null, driver_id: demoRey.id, created_at: `${addDays(today, -80)}T08:00:00Z`, file_name: "license-rey.pdf" }),
];

// Feature 013: older versions. ROLNET-2's OR/CR has two History entries and an old revert whose file
// is deleted; ROLNET-3's MTOP has a reverted renewal still kept; ROLNET-5's MTOP was a first upload
// that was removed (kept); ROLNET-1's insurance was just restored (Revert upload is hidden).
export const demoDocumentVersions: DemoDocument[] = [
  demoDoc({ id: demoId(6, 31), document_type: "or_cr", document_number: "ORCR-0001", expires_on: addDays(today, -368), unit_id: demoUnits[1].id, driver_id: null, created_at: `${addDays(today, -400)}T08:00:00Z`, lifecycle_status: "superseded", superseded_at: `${addDays(today, -30)}T08:00:00Z`, file_name: "orcr-rolnet-2-2024.jpg", mime_type: "image/jpeg" }),
  demoDoc({ id: demoId(6, 32), document_type: "or_cr", document_number: "ORCR-0000", expires_on: addDays(today, -733), unit_id: demoUnits[1].id, driver_id: null, created_at: `${addDays(today, -760)}T08:00:00Z`, lifecycle_status: "superseded", superseded_at: `${addDays(today, -400)}T08:00:00Z`, file_name: "orcr-rolnet-2-2023.jpg", mime_type: "image/jpeg" }),
  demoDoc({ id: demoId(6, 33), document_type: "or_cr", document_number: "ORCR-WRONG", expires_on: addDays(today, 300), unit_id: demoUnits[1].id, driver_id: null, created_at: `${addDays(today, -41)}T08:00:00Z`, lifecycle_status: "reverted", reverted_at: `${addDays(today, -40)}T08:00:00Z`, reverted_by: "demo-owner", purge_after: `${addDays(today, -10)}T08:00:00Z`, file_deleted_at: `${addDays(today, -9)}T18:00:00Z`, file_name: "scan-0042.pdf" }),
  demoDoc({ id: demoId(6, 34), document_type: "mtop_franchise", document_number: "MTOP-9999", expires_on: addDays(today, 360), unit_id: demoUnits[2].id, driver_id: null, created_at: `${addDays(today, -4)}T08:00:00Z`, lifecycle_status: "reverted", reverted_at: `${addDays(today, -3)}T08:00:00Z`, reverted_by: "demo-owner", purge_after: `${addDays(today, 27)}T08:00:00Z`, file_name: "mtop-wrong-unit.pdf" }),
  demoDoc({ id: demoId(6, 35), document_type: "mtop_franchise", document_number: "MTOP-0005", expires_on: addDays(today, 200), unit_id: demoUnits[4].id, driver_id: null, created_at: `${addDays(today, -6)}T08:00:00Z`, lifecycle_status: "reverted", reverted_at: `${addDays(today, -5)}T08:00:00Z`, reverted_by: "demo-owner", purge_after: `${addDays(today, 25)}T08:00:00Z`, file_name: "mtop-rolnet-5.pdf" }),
  demoDoc({ id: demoId(6, 36), document_type: "insurance", document_number: "INS-0002", expires_on: addDays(today, 375), unit_id: demoUnits[0].id, driver_id: null, created_at: `${addDays(today, -2)}T08:00:00Z`, lifecycle_status: "superseded", superseded_at: `${addDays(today, -1)}T08:00:00Z`, file_name: "insurance-rolnet-1-2026.pdf" }),
];

export const demoDocumentEvents = [
  { id: demoId(7, 1), document_type: "insurance", unit_id: demoUnits[0].id as string | null, driver_id: null as string | null, kind: "renewed", version_id: demoId(6, 36), summary: "Renewed with insurance-rolnet-1-2026.pdf. insurance-rolnet-1-2025.pdf moved to history.", occurred_at: `${addDays(today, -2)}T08:00:00Z` },
  { id: demoId(7, 2), document_type: "insurance", unit_id: demoUnits[0].id as string | null, driver_id: null as string | null, kind: "restored", version_id: "00000000-0000-4000-8000-000000000061", summary: "Restored insurance-rolnet-1-2025.pdf. insurance-rolnet-1-2026.pdf moved to history.", occurred_at: `${addDays(today, -1)}T08:00:00Z` },
  { id: demoId(7, 3), document_type: "or_cr", unit_id: demoUnits[1].id as string | null, driver_id: null as string | null, kind: "reverted", version_id: demoId(6, 33), summary: "Reverted scan-0042.pdf. orcr-rolnet-2-2024.jpg restored.", occurred_at: `${addDays(today, -40)}T08:00:00Z` },
  { id: demoId(7, 4), document_type: "or_cr", unit_id: demoUnits[1].id as string | null, driver_id: null as string | null, kind: "renewed", version_id: demoId(6, 2), summary: "Renewed with orcr-rolnet-2.jpg. orcr-rolnet-2-2024.jpg moved to history.", occurred_at: `${addDays(today, -30)}T08:00:00Z` },
  { id: demoId(7, 5), document_type: "mtop_franchise", unit_id: demoUnits[2].id as string | null, driver_id: null as string | null, kind: "reverted", version_id: demoId(6, 34), summary: "Reverted mtop-wrong-unit.pdf. mtop-rolnet-3.pdf restored.", occurred_at: `${addDays(today, -3)}T08:00:00Z` },
  { id: demoId(7, 6), document_type: "mtop_franchise", unit_id: demoUnits[4].id as string | null, driver_id: null as string | null, kind: "removed", version_id: demoId(6, 35), summary: "Reverted mtop-rolnet-5.pdf. Document removed.", occurred_at: `${addDays(today, -5)}T08:00:00Z` },
];
export const demoOwnerName = "Demo Owner";

/** When each demo unit in repair went into repair. T-007 has no recorded time. */
export const demoInRepairSince: Record<string, string> = { [demoUnits[1].id]: `${addDays(today, -9)}T02:00:00Z` };

export const demoAuditEvents = Array.from({ length: 15 }, (_, index) => ({ id: 15 - index, occurred_at: `${addDays(today, -index)}T08:00:00Z`, action: index === 14 ? "insert" : index % 3 ? "update" : "insert", entity_type: ["units", "drivers", "remittances", "expenses", "documents"][index % 5] }));
