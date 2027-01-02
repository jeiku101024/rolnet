# Research: Unit "In Service From" Date

## R1. Where the current rule lives
Decision: change it in four places, all keyed on the same expression today, `(units.created_at at time zone 'Asia/Manila')::date`.
- `lib/units/status-on.ts` `existsOn(createdAt, date)`: used by `daily-board.ts` (line 76) and `assignment-board.ts` (line 75).
- `validate_unit_assignment()` trigger function. Its latest definition is in `20261102000100_driver_absences.sql` (line 165; it superseded the one in `20261101000100_unit_assignments.sql`), same message "This unit wasn't in the fleet on this date.".
- `validate_remittance()` latest definition: `20270101000200_free_disposition_rules.sql` (same message). Earlier definition in `20261101000300` is superseded.
- The release-day seed in `20261101000300` was a one-time insert; not touched.
Rationale: the UI hides cards, but only the database can stop a bad insert, so both must change together.

## R2. Representation
Decision: `units.in_service_from date not null`, default `(now() at time zone 'Asia/Manila')::date`, backfilled by the migration from `created_at` in `Asia/Manila`.
Rationale: a plain calendar date needs no time zone at read time, so the boards compare strings (`in_service_from <= date`) like they do for `service_date`. Backfill keeps every existing unit's behaviour identical (FR-007).
Alternatives: keep `created_at` and let owners edit it (rejects: it is an audit timestamp and must not change); a separate history table (rejects: over-built, the audit trail already records old and new values).

## R3. Validation (FR-006)
Decision: a `BEFORE INSERT OR UPDATE OF in_service_from` trigger on `units`:
1. `in_service_from` later than today in `Asia/Manila` → error "A unit can't start in the future."
2. On update, `in_service_from` later than the earliest non-deleted `unit_assignments.service_date` or `remittances.service_date` for the unit → error naming that date ("This unit already has a record on Dec 30, 2026. Pick that date or earlier.").
Rationale: enforced in the database so the bulk function, forms and any future path share it. Soft-deleted records are ignored (they no longer constrain).
The trigger function is a plain invoker function with no EXECUTE grant needed (triggers do not need it), reading `unit_assignments` and `remittances` which the owner can already read under RLS; to be safe and deterministic it is `security definer` with a pinned `search_path` and takes no caller input, so RLS cannot hide a record from it. Unapproved users get the same early-return guard as the other definer triggers (memory: definer trigger before RLS).

## R4. Edit lock interaction (feature 005)
Decision: `in_service_from` stays editable while a unit is In repair or Retired.
Rationale: feature 005 locks descriptive fields (body number, plate, motorcycle) while a unit is not active; the start date is history, not a description, and the owner may need to correct it for a retired unit. Checked: the lock trigger in `20261030000100_status_locking.sql` compares named columns (body number, plate, motorcycle), so `in_service_from` is not locked and no change is needed.

## R5. Bulk action (FR-007a)
Decision: one `security definer` function `set_units_in_service_from(p_date date, p_apply boolean)` that:
- calls `require_owner()` first;
- considers non-archived, non-deleted units;
- for each unit: skip if `p_date` is later than its earliest record (returned in `skipped` with that date), skip if already equal, else update (audited by the existing units audit path);
- returns `jsonb { changed int, unchanged int, skipped [{unit_id, name, earliest_record}] }`;
- `p_apply = false` returns the same counts without writing (the confirmation preview).
Grant EXECUTE to `authenticated` in the same migration because the app calls it; revoke from `public`, `anon`.
Rationale: one transaction, one round trip, same validation as the trigger, and the preview cannot drift from the apply. The "date ≤ today" rule is enforced by the same trigger and pre-checked in the function.
Alternatives: loop over `updateUnit` from the server action (rejects: N round trips, partial failure, no single confirmation count).

## R6. Audit (FR-008)
Decision: rely on the existing generic `units_business_audit` trigger (`audit_business_change()`, from `20261027000100`), which records changed fields with old and new values. Verify in pgTAP that an `in_service_from` change produces an audit event whose changed fields include the column; if `audit_business_change()` turns out to list columns explicitly, add the column in the migration.
Rationale: constitution III; no second logging mechanism.

## R7. Empty-state hint (FR-010)
Decision: the page query already loads all non-archived units with their `in_service_from`; when the board has no cards and at least one unit has `in_service_from > date`, show "No units in service on this date. Earliest unit starts on {date}." Otherwise keep "No units scheduled for this date." Pure function in the board builder so it is unit tested.

## R8. Display of the date
Decision: Units register list and unit page show "In service from" formatted with the existing date formatter; sortable/filterable list controls are unchanged (no new control).
Rationale: spec FR-009 only asks to display it.

## R9. Other uses of `units.created_at`
Decision: at implementation, grep `created_at` joined to `units` in `lib/` and `app/` and leave any that mean "record created" (audit, sorting by newest) alone; only rule-of-existence uses move. Known ones are in R1.

## Implementation note (T002): uses of `created_at` checked
Rule-of-existence uses, all moved to `in_service_from`: `lib/units/status-on.ts` (`existsOn`), `lib/remittances/daily-board.ts` and `daily-query.ts`, `lib/units/assignment-board.ts` and `assignment-query.ts`, `lib/demo/mode.ts` (demo units gained `in_service_from`), and the two database trigger functions in `20270102000500_unit_in_service_from.sql`. Left alone because they mean "record created": audit fields, `updated_at: unit.created_at` in the demo units list, sort/order uses, and `created_at` on documents, drivers and the sinking fund.
