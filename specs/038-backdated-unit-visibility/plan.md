# Implementation Plan: Unit "In Service From" Date

**Branch**: `038-backdated-unit-visibility` | **Date**: 2027-01-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/038-backdated-unit-visibility/spec.md`

## Summary

Units currently appear in the Remittances Daily view and Daily assignment view only from the fleet day their
row was created (`units.created_at`, feature 010 FR-011a), and the database rejects assignments and
remittances before that day. Add a stored, editable `units.in_service_from` date and use it everywhere
`created_at` is used for that rule: the two daily-view builders, the assignment trigger, and the remittance
trigger. Existing units are backfilled from `created_at` (no behaviour change). The Add unit form and the
unit page Details gain the field, the Units register shows it, and the owner gets a one-time bulk action
"Set all units to start on [date]" backed by one owner-checked SQL function.

## Technical Context

**Language/Version**: TypeScript, Next.js (App Router, Cloudflare Workers build), React, Tailwind tokens in `app/globals.css`

**Primary Dependencies**: existing only (Supabase client, zod, shadcn `base-nova` dialog/input/button). No new libraries.

**Storage**: PostgreSQL (Supabase). One new column on `units`, one validation trigger, two replaced trigger functions, one new SQL function.

**Testing**: Vitest (board builders, validation schema), pgTAP (`supabase/tests/constraints`, `rls`), Playwright e2e at 360 px in demo mode

**Target Platform**: Mobile-first web (360 px phone, landscape, desktop)

**Project Type**: Web application (single Next.js monolith)

**Performance Goals**: No change; one extra `date` column read on two existing queries

**Constraints**: Fleet time zone `Asia/Manila` for every "today" decision; migrations are new files only; new `public` functions start with no EXECUTE for `anon`/`authenticated`; `types/database.ts` is hand-maintained; tokens only in UI; 360 px

**Scale/Scope**: about 10 to 40 units; 1 migration, about 8 TypeScript files, 2 dialogs/sections, 1 pgTAP file, 2 Vitest files, 1 e2e

## Constitution Check

| Principle | Result |
|-----------|--------|
| I. Free tier | Pass: no new service or dependency |
| II. Monolith simplicity | Pass: one column and one function in the existing database; no new abstraction |
| III. Data integrity and audit | Pass: business row keeps its audit fields; changes go through the existing audited `units` update path; no hard delete; the database, not only the UI, refuses a date that would orphan a record |
| IV. Mobile-first | Pass: date input and bulk dialog verified at 360 px |
| V. Compliance documents | Pass: not affected |

Post-design re-check: still passes; no Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/038-backdated-unit-visibility/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-and-actions.md
└── tasks.md   # created by /speckit-tasks
```

### Source Code (repository root)

```text
supabase/migrations/20270102000500_unit_in_service_from.sql   # new (column, trigger, 2 function replacements, bulk fn)
supabase/tests/constraints/490_unit_in_service_from.sql       # new pgTAP
supabase/tests/rls/280_unit_in_service_from_rls.sql           # new pgTAP (owner/staff/anon on bulk fn)
types/database.ts                                             # add column + function by hand
lib/units/status-on.ts                                        # existsOn compares in_service_from
lib/remittances/daily-board.ts, daily-query.ts                # use in_service_from
lib/units/assignment-board.ts, assignment-query.ts            # use in_service_from; earliest-start hint
lib/validation/units.ts                                       # inServiceFrom field, bulk schema
app/actions/units.ts                                          # create/update accept it; setAllUnitsInServiceFrom
components/units/add-unit-dialog.tsx                          # date field, default today
components/units/unit-details-section.tsx                     # show and edit
components/units/set-all-in-service-dialog.tsx                # new bulk dialog (owner)
app/(owner)/units/page.tsx, app/(owner)/units/[id]/page.tsx   # show date, mount bulk action
components/remittances/daily-view.tsx, components/units/assignment-view.tsx   # empty-state hint
lib/demo/mode.ts                                              # demo units get in_service_from
tests/unit/ (status-on, daily-board, assignment-board, daily-view, unit-dialogs) # updated; new set-all-in-service-dialog test
tests/e2e/unit-in-service-from.spec.ts                        # new (edited by the US2 tasks, then the US3 tasks)
```

**Structure Decision**: single-project Next.js monolith; the rule lives in the database (authoritative) and
is mirrored by the pure board builders (display).

## Complexity Tracking

None.
