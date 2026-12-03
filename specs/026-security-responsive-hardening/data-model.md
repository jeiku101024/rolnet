# Data Model: Security and Cross-Device Hardening (026)

This feature adds no new business tables. It tightens existing ones in one new migration
(append-only, with pgTAP coverage) and adds one browser cookie.

## Constraint changes (R8)

These limits match the client's `MAX_CENTAVOS`. Each one is added `NOT VALID` and then validated,
after a check confirms that no existing row is above the cap.

| Table | Column | New check |
|-------|--------|-----------|
| `expenses` | `amount_centavos` | `<= 999999999` |
| `remittance_payments` | `amount_centavos` | `<= 999999999` |
| `remittances` | `amount_due_centavos` | `<= 999999999` |
| `sf_transactions` (+ `sf_check_amount()` helper) | amount | `<= 999999999` |

## Trigger and function changes (R10)

| Object | Change |
|--------|--------|
| `set_audit_fields()` | INSERT with `auth.uid()` not null: `created_by := auth.uid()`, `created_at := now()`. UPDATE: `created_by := old.created_by`, `created_at := old.created_at`. |
| `driver_absences` / `driver_absence_confirmations` | New BEFORE trigger: `confirmed_by` on INSERT, and `cancelled_by` / `ended_early_by` when those columns change, are each set to `auth.uid()`. |
| `validate_mileage_reading()`, `validate_driver_assignment()` | First line: `if auth.uid() is not null and not public.is_approved_user() then return new; end if;` |
| `guard_soft_delete_columns` | Attached to `unit_assignments`, `driver_absences`, `driver_absence_confirmations`. |
| `approve_staff_registration` / `reject_staff_registration` / `set_staff_account_status` | `write_audit_event` is given `'profiles'` as the entity type. |
| Grants | `revoke insert on audit_events from authenticated`; `revoke truncate, references, trigger on all tables in schema public from authenticated` (+ default privileges). |
| Storage | `documents` bucket: `allowed_mime_types` reset to pdf/jpeg/png/webp. The receipts `delete` policy on `storage.objects` is dropped. |

Function signatures and grants are unchanged. Re-created functions keep `set search_path = public`
and get no new EXECUTE grants.

## Browser state (R4)

| Name | Type | Attributes | Lifecycle |
|------|------|------------|-----------|
| `rolnet_seen` | cookie, value = ISO timestamp of last refresh | HttpOnly; Secure (prod); SameSite=Lax; Path=/; Max-Age=604800 (7 days) | Set at sign-in. Refreshed by the proxy when older than 12 hours. Cleared at sign-out. If it is missing while a Supabase session exists, the proxy signs the user out. |

## Finding record (FR-003)

Kept as rows in [findings.md](findings.md), not in the database.

| Field | Rule |
|-------|------|
| `id` | `F01`… |
| `severity` | critical, high, medium, low, or info |
| `where` | file or object |
| `harm` | plain language |
| `fix` | research ref (R1–R13) |
| `status` | `open`, `fixed`, or `deferred (reason)`. Deferral is allowed only for medium (with a reason) or low. |
