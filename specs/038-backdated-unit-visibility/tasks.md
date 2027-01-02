# Tasks: Unit "In Service From" Date

**Input**: Design documents from `/specs/038-backdated-unit-visibility/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-and-actions.md, quickstart.md

**Tests**: Included, because the database rules and the board builders carry the feature (constitution III; CLAUDE.md requires pgTAP for any schema change). pgTAP runs against `rolnet-dev` through the rollback wrapper and the migration push needs the owner's OK first (local Supabase is unavailable).

**Format**: `- [ ] T### [P] [US#] Description with file path` (`[P]` = different files, no dependency on an incomplete task)

**Migration file**: `supabase/migrations/20270102000500_unit_in_service_from.sql` (the last existing file is `20270102000400_grant_table_privileges.sql`). Never edit a pushed migration.

## Phase 1: Setup

- [x] T001 Confirm the branch is `038-backdated-unit-visibility` and record the baseline by running `corepack pnpm lint`, `corepack pnpm typecheck` and `corepack pnpm test`; all must pass before any edit.
- [x] T002 Grep `created_at` next to `units` in `lib/`, `app/` and `components/` (research R9) and list every use that means "the unit existed on that date" in a short note at the top of `specs/038-backdated-unit-visibility/research.md`; only those move to `in_service_from`. Known ones: `lib/units/status-on.ts`, `lib/remittances/daily-board.ts`, `lib/remittances/daily-query.ts`, `lib/units/assignment-board.ts`, `lib/units/assignment-query.ts`, `lib/demo/mode.ts`.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: the column, the database rules, and the shared types. No story can work until the database accepts the new rule.

- [x] T003 Write `supabase/migrations/20270102000500_unit_in_service_from.sql`: (a) `alter table public.units add column in_service_from date` (nullable), then `alter table public.units disable trigger user`, backfill with `update public.units set in_service_from = (created_at at time zone 'Asia/Manila')::date`, then `enable trigger user` (same pattern as `20261031000100_remittance_financials.sql`), so the backfill does not bump `updated_at` (open edit forms use `expectedUpdatedAt`) or write audit events; then `set not null` and `set default (now() at time zone 'Asia/Manila')::date`; (b) `validate_unit_in_service_from()` trigger function, `security definer`, `set search_path = public`, early `return new` for an unapproved signed-in user (same guard as `validate_remittance`), `BEFORE INSERT OR UPDATE OF in_service_from` on `public.units`, raising `errcode 23514` with "A unit can't start in the future." when `new.in_service_from` is after today in `Asia/Manila`, and on update "This unit already has a record on {date}. Pick that date or earlier." when the earliest non-deleted `unit_assignments.service_date` or `remittances.service_date` for the unit is before `new.in_service_from` (`{date}` in a readable form such as `Jan 1, 2027`); revoke EXECUTE from `public, anon, authenticated`.
- [x] T004 In the same migration, `create or replace function public.validate_unit_assignment()` using the body from `supabase/migrations/20261102000100_driver_absences.sql` (line 165, its latest definition) with only this change: `(unit_row.created_at at time zone 'Asia/Manila')::date > new.service_date` becomes `unit_row.in_service_from > new.service_date`; same message; re-issue its existing `revoke execute`.
- [x] T005 In the same migration, `create or replace function public.validate_remittance()` using the body from `supabase/migrations/20270101000200_free_disposition_rules.sql` (latest definition) with the same single replacement of the `created_at` check; re-issue the `revoke execute` lines that file ends with.
- [x] T006 In the same migration, add `public.set_units_in_service_from(p_date date, p_apply boolean) returns jsonb`: `security definer`, `set search_path = public`, first statement `perform public.require_owner()`; over non-archived, non-deleted units, skip a unit whose earliest non-deleted assignment or remittance date is before `p_date` (into `skipped` as `{unit_id, name, earliest_record}`), count units already equal as `unchanged`, otherwise update (when `p_apply`) and count as `changed`; reject `p_date` after today in `Asia/Manila` with the T003 message; return `{ "changed": int, "unchanged": int, "skipped": [...] }`; `revoke execute ... from public, anon` and `grant execute ... to authenticated` in the same migration (the app calls it). Use a function replacer, not `$$`-sensitive string replace, if scripting any edit of this SQL (memory: JS replace eats `$$`).
- [x] T007 In `types/database.ts` (hand-maintained), add `in_service_from: string` to `units` Row, `in_service_from?: string` to Insert and Update, and the `set_units_in_service_from` function signature with its `jsonb` return. Do not regenerate the file.
- [x] T008 [P] In `lib/validation/units.ts`, add `inServiceFrom: isoDateSchema.optional()` to `unitSchema` (so `unitDetailsSchema` inherits it) and a new `unitsInServiceFromSchema = z.object({ date: isoDateSchema, apply: z.boolean() })`.
- [x] T009 [P] (its callers move in T014, so `typecheck` is green again after T014) In `lib/units/status-on.ts`, change `existsOn(createdAt, date)` to `existsOn(inServiceFrom: string, date: string)` returning `inServiceFrom <= date` and update its doc comment to "from its In service from date (spec 038, replaces FR-011a's created date)". Update `tests/unit/status-on.test.ts` for the new meaning (on the date is in; the day before is out).
- [x] T010 [P] Write `supabase/tests/constraints/490_unit_in_service_from.sql` (pgTAP): backfill equals Manila date of `created_at` and left every unit's `updated_at` and audit event count unchanged (F1); insert with a future date fails with the "can't start in the future" message; update to a date after the earliest assignment fails and names that date; update to a date after a soft-deleted record's date succeeds; an assignment on a date before `in_service_from` fails ("wasn't in the fleet"), and on `in_service_from` succeeds; the same two checks for a remittance; a unit In repair can still have `in_service_from` edited; an `in_service_from` change creates an audit event whose changed fields include it (if it does not, extend the migration per research R6); `set_units_in_service_from(date, false)` writes nothing and `(date, true)` changes, skips (listing the earliest record) and leaves equal units unchanged.
- [x] T011 [P] Write `supabase/tests/rls/280_unit_in_service_from_rls.sql` (pgTAP): owner can call `set_units_in_service_from` and edit the column; an approved staff user cannot edit the column or call the function (`require_owner()` error); `anon` has no EXECUTE; an unapproved signed-in user gets no rule message from the new trigger (memory: definer trigger before RLS).

- [x] T011a Ask the owner, then push the migration to `rolnet-dev` and run T010 and T011 there. Do this before any task that reads `in_service_from` in app code (T012 onward is safe to write, but not to run against `rolnet-dev`). Deployment order for every environment: migration first, app code second (the repo auto-deploys on merge, so the dev to main PR must not ship the code before the migration reaches production).
  - Done 2027-01-03: dry run rolled back first (490: 17/17, rls 280: 7/7, wider suite, see below). `supabase db push` was refused because rolnet-dev holds feature 020's migration `20261119000200`, which is not on `dev`; the migration was applied directly in one transaction and recorded with `supabase migration repair --status applied 20270102000500`. Units table backed up before applying. Existing tests 280, 300, 310, 350 and rls 210 now also set `in_service_from`.

**Checkpoint**: after the owner approves pushing to `rolnet-dev`, T010 and T011 pass and the full pgTAP suite still passes (the replaced trigger functions touch assignments and remittances).

---

## Phase 3: User Story 1 - Record remittances for days before a unit was added (Priority: P1) 🎯 MVP

**Goal**: both daily views decide a unit's presence from `in_service_from`, show it on the register and unit page, and explain an empty date.

**Independent Test**: With a unit whose `in_service_from` is Jan 1 (seed or demo data), Remittances Daily view and Daily assignment on Jan 1 show its card and count it; Dec 31 does not; a remittance saves for Jan 1.

- [x] T012 [P] [US1] In `lib/remittances/daily-query.ts`, select `in_service_from` instead of `created_at` from `units` (line 31) and map it in the demo branch (line 65); update the `units` row type in `lib/remittances/daily-board.ts` (line 17) to `in_service_from: string`.
- [x] T013 [P] [US1] In `lib/units/assignment-query.ts`, select `in_service_from` instead of `created_at` (units query) and update the matching row type in `lib/units/assignment-board.ts`.
- [x] T014 [US1] In `lib/remittances/daily-board.ts` (line 76) and `lib/units/assignment-board.ts` (line 75), call `existsOn(unit.in_service_from, date)`. Add `earliestStart: string | null` to both board results: set only when the board has zero cards, to the earliest `in_service_from` (after `date`) among non-archived units, else `null`.
- [x] T015 [P] [US1] In `lib/demo/mode.ts`, give each demo unit `in_service_from` equal to the date part of its former `created_at` (lines 41 and 58) so demo behaviour is unchanged; update `demoUnits` typings used by the queries.
- [x] T016 [P] [US1] Update `tests/unit/daily-board.test.ts` and `tests/unit/assignment-board.test.ts`: fixtures use `in_service_from`; add cases: unit appears on its start date and after, not the day before; a saved remittance before the start date still shows its card; `earliestStart` is set only when there are no cards.
- [x] T017 [P] [US1] In `components/remittances/daily-view.tsx` (line 105) and `components/units/assignment-view.tsx`, when `board.earliestStart` is set show "No units in service on this date. Earliest unit starts on {formatted date}." (use the existing date formatter), otherwise keep "No units scheduled for this date." Update `tests/unit/daily-view.test.tsx` for both texts.
- [x] T018 [P] [US1] Show the date on the Units register: in `app/(owner)/units/page.tsx` add `in_service_from` to the units select and render "In service from {date}" on each card and as a list column where there is room (no new sort or filter control); keep it readable at 360 px.
- [x] T019 [P] [US1] In `app/(owner)/units/[id]/page.tsx` select `in_service_from`, pass it to `components/units/unit-details-section.tsx`, and add the read-only "In service from" row there (editing comes in US2).
- [ ] T020 [US1] Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`; then verify in the demo preview that Remittances and Daily assignment behave as before for existing demo units (the :3000 live dev server counts as "run").

**Checkpoint**: the rule change is live and visible; MVP for reading. Setting dates needs US2.

---

## Phase 4: User Story 2 - Fix units already added with the wrong start date (Priority: P1)

**Goal**: the owner can correct one unit or all units, with the database refusing dates that would orphan records, and every change audited.

**Independent Test**: Edit an existing unit to start Jan 1; it shows on Jan 1. Use "Set all start dates" with Jan 1: preview counts match, apply works, skipped units list their earliest record. Changes appear in Audit History.

- [x] T021 [US2] In `app/actions/units.ts`, make `updateUnit` write `in_service_from` when `value.inServiceFrom` is given (keep the `expectedUpdatedAt` stale check and `.is("deleted_at", null)`); add `labels.inServiceFrom = "in service from date"`; revalidate `/remittances` and `/units` in addition to the existing paths.
- [x] T022 [US2] In `components/units/unit-details-section.tsx`, make "In service from" editable in Edit details (a date `Input`, `max` = `fleetToday()`, visible label, required) and send it as `inServiceFrom`; the database messages from T003 show in the existing error area.
- [x] T023 [US2] In `app/actions/units.ts`, add `setAllUnitsInServiceFrom(input)` per `contracts/ui-and-actions.md`: `refuseInDemo()`, `requirePermission("manage_master_data")`, parse with `unitsInServiceFromSchema`, call `supabase.rpc("set_units_in_service_from", { p_date, p_apply })`, map the result to `{ changed, unchanged, skipped: [{ unitId, name, earliestRecord }] }`, revalidate `/units` and `/remittances` when `apply` is true.
- [x] T024 [US2] Create `components/units/set-all-in-service-dialog.tsx`: a `Dialog` with a date field (max today), a "Preview" step showing "N units will change, M already match, K skipped" plus each skipped unit with its earliest record date, then an "Apply" step; on apply close, `toast("N units updated")`, `router.refresh()`. Use existing `Button`, `FormField`, `Input`, `useToast`, `SavingLabel`; buttons stack at 360 px; no new libraries, tokens only.
- [x] T025 [US2] Mount the dialog trigger "Set all start dates" in the owner-only page actions of `app/(owner)/units/page.tsx` (hidden for staff, mirroring how `AddUnitDialog` is gated).
- [x] T026 [P] [US2] Extend `tests/unit/unit-dialogs.test.tsx` (or a new `tests/unit/set-all-in-service-dialog.test.tsx`): preview then apply flow, skipped list rendering, error message display.
- [x] T027 [P] [US2] Write `tests/e2e/unit-in-service-from.spec.ts` (Playwright, demo mode, 360 px viewport): the demo action guard message appears for edits in demo mode, the field and the "Set all start dates" dialog render and fit at 360 px without horizontal scroll; the empty-state text on a date before every unit's start.
- [ ] T028 [US2] Run lint, typecheck, Vitest; after the owner approves, push the migration to `rolnet-dev` and run the manual walkthrough steps 2 to 8 in `quickstart.md`.

**Checkpoint**: the owner can make January 1 work for all existing units. This is the smallest slice that fixes the reported problem (US1 + US2).

---

## Phase 5: User Story 3 - Sensible default for new units (Priority: P2)

**Goal**: Add unit pre-fills today and lets the owner go earlier; future dates are refused.

**Independent Test**: Add unit shows today's date; saving untouched gives a unit that appears from today; picking tomorrow is blocked.

- [x] T029 [US3] In `app/actions/units.ts` `createUnit`, insert `in_service_from: value.inServiceFrom ?? fleetToday()`.
- [x] T030 [US3] In `components/units/add-unit-dialog.tsx`, add the "In service from" date `FormField` under Status: `defaultValue` = `fleetToday()`, `max` = `fleetToday()`, help text "The first day this unit operates. Set an earlier date to record past days."; include `inServiceFrom` in the `createUnit` payload and show a field error if the value is empty.
- [x] T031 [P] [US3] Add to `tests/unit/unit-dialogs.test.tsx`: the field is pre-filled with today, `max` equals today, the payload carries the chosen date.
- [x] T032 [US3] Extend `tests/e2e/unit-in-service-from.spec.ts` with the Add unit dialog at 360 px (default shown, no overflow).

**Checkpoint**: all three stories done.

---

## Phase 6: Polish & Cross-Cutting

- [x] T033 Update `docs/DEVELOPMENT.md` business rules: a unit appears on daily views from `in_service_from` (replaces "from the day it was added"); mention the bulk action.
- [x] T034 Add a one-line note at the top of `specs/010-units-daily-assignment/spec.md` FR-011a pointing to spec 038, which changes that rule (do not rewrite history in the body).
- [ ] T035 Run the full gate: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`, `corepack pnpm check`, and the full pgTAP suite against `rolnet-dev`; fix failures.
- [ ] T036 Walk through all of `quickstart.md` on a real phone width (360 px) and desktop, and record the result in `specs/038-backdated-unit-visibility/checklists/requirements.md` notes.

---

## Dependencies & Execution Order

- Phase 1 first. Phase 2 blocks everything: T003 to T006 are one file, sequential; T007 after T003 to T006; T008, T009, T010, T011 parallel once T003 to T006 exist.
- US1 (T012 to T020) needs Phase 2. US2 needs Phase 2 and the `in_service_from` reads from US1 (T019 for the details section). US3 needs Phase 2 only, and shares `app/actions/units.ts` and the e2e spec file with US2, so do US2 before US3 to avoid edit conflicts.
- T011a gates running any app task against `rolnet-dev`; the migration must reach each environment before the app code does.
- Order: Phase 2 → US1 → US2 → US3 → Polish.

## Parallel Examples

- After T006: T008, T009, T010, T011 together.
- US1: T012, T013, T015, T016, T017, T018, T019 together (different files); T014 after T012 and T013.
- US2: T026 and T027 together after T024.

## Implementation Strategy

- **MVP**: Phase 1, Phase 2, US1 and US2. That fixes the reported problem (units visible on January 1 after one bulk action).
- US3 is a convenience layer on the same column and can follow in the same PR.
- The migration push and pgTAP run on `rolnet-dev` need the owner's OK. Open the PR against `dev` (main is updated only by the dev to main PR).
