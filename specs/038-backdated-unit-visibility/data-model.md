# Data Model: Unit "In Service From" Date

## Changed table: `units`

| Column | Type | Rules |
|--------|------|-------|
| `in_service_from` (new) | `date not null` | Default: today in `Asia/Manila`. Backfilled for existing rows with `(created_at at time zone 'Asia/Manila')::date`. Never after today. Never after the unit's earliest non-deleted assignment or remittance date. Editable by the owner only (existing `units` RLS). Editable in any status. Changes are audited. |

Unchanged: `created_at` stays the audit timestamp and is no longer used to decide which dates a unit exists on.

## Validation trigger: `validate_unit_in_service_from` (BEFORE INSERT OR UPDATE OF in_service_from)

| Check | Error message (plain language) |
|-------|--------------------------------|
| `new.in_service_from > today(Asia/Manila)` | "A unit can't start in the future." |
| update only: earliest non-deleted `unit_assignments.service_date` or `remittances.service_date` for the unit is earlier than `new.in_service_from` | "This unit already has a record on {date}. Pick that date or earlier." |

## Replaced functions (new `create or replace`, full latest body kept)

| Function | Change |
|----------|--------|
| `validate_unit_assignment()` (trigger on `unit_assignments`; body copied from `20261102000100_driver_absences.sql`, its latest definition) | `unit_row.created_at ... > new.service_date` becomes `unit_row.in_service_from > new.service_date`. Message unchanged. |
| `validate_remittance()` (trigger on `remittances`) | Same replacement, on top of the `20270101000200` body. |

Both keep their `revoke execute ... from public, anon, authenticated`.

## New function: `set_units_in_service_from(p_date date, p_apply boolean) returns jsonb`

`security definer`, `set search_path = public`, first statement `perform public.require_owner()`. Grant `authenticated`, revoke `public`, `anon`.

Result shape: `{ "changed": int, "unchanged": int, "skipped": [ { "unit_id": uuid, "name": text, "earliest_record": date } ] }`.

## View models (TypeScript, not stored)

- `DailyRows.units[]` and `AssignmentRows.units[]`: replace `created_at` with `in_service_from: string` (YYYY-MM-DD).
- `existsOn(inServiceFrom, date)`: `inServiceFrom <= date`.
- `DailyBoard` and the assignment board gain `earliestStart: string | null` (earliest `in_service_from` among non-archived units after `date`, only set when there are zero cards) for the empty-state hint.

## Demo data
`lib/demo/mode.ts` units get `in_service_from` (their former created day) so demo mode behaves as today.
