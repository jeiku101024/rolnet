# Implementation Plan: Add Multiple Participants to the Sinking Fund

**Branch**: `033-sf-add-multiple-participants` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/033-sf-add-multiple-participants/spec.md`

## Summary

The Add participant dialog becomes a list builder: drivers picked from "Import from drivers" (or all at once) show as removable chips and never fill a name box; typed names live in their own rows; Notes and "Clear driver" are gone; Save shows the count and is enabled with one entry. One new SQL function, `sf_add_participants(jsonb)`, creates the whole batch in one transaction (all-or-nothing, up to 50), taking each driver entry's name from the driver record. One new Server Action calls it. The existing single-add function and action stay untouched. See [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Next.js (this repo's version: read `node_modules/next/dist/docs/` before touching framework code), React 19, PostgreSQL 15 (Supabase)

**Primary Dependencies**: existing only: shadcn `base-nova` components, Tailwind tokens in `app/globals.css`, Zod, Supabase JS. No new dependency.

**Storage**: Supabase Postgres. No table or column change. One new function `sf_add_participants(jsonb)`, one new migration.

**Testing**: Vitest (`tests/unit`), Playwright (`tests/e2e`; writes are refused in demo mode, so the 50-entry case uses a seeded dev database or a unit test with a 360 px check), pgTAP (`supabase/tests/constraints`). pgTAP runs against `rolnet-dev` through the rollback wrapper because there is no local Supabase; ask before running it.

**Target Platform**: Mobile-first web app on Cloudflare Workers (vinext), 360 px minimum viewport, light and dark themes.

**Project Type**: Single Next.js monolith with a Supabase database.

**Performance Goals**: A 50-entry batch saves in one round trip (one transaction, one advisory lock).

**Constraints**: Free tier only; soft delete only (nothing deleted here); new function starts with no EXECUTE for `anon`/`authenticated`, then grants `authenticated` in the same migration because the app calls it, and checks the caller with `sf_require_approved()`; tokens only, no hex colors or arbitrary sizes.

**Scale/Scope**: 1 migration, 1 pgTAP file, about 5 source files, about 4 test files. No new screen.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result |
|-----------|--------|
| I. Free tier | Pass. No new service or dependency. |
| Project rule (CLAUDE.md) | Pass, by choice. The function checks the caller with `sf_require_approved()`, the same access as single add and FR-015 (any approved user), not `require_owner()`. |
| II. Monolith | Pass. One function, one action, one component change. |
| III. Integrity and audit | Pass. One transactional function, so no partial batch. Rows get the same timestamps and actor columns as single add. No money involved. |
| IV. Mobile-first | Pass. Chips wrap, list scrolls inside the dialog, Save stays visible at 360 px; checked in the e2e test. |
| V. Documents | Not affected. |

Re-check after design: still passes; no entries in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/033-sf-add-multiple-participants/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── add-participants.md
└── tasks.md             # from /speckit-tasks
```

### Source Code (repository root)

```text
supabase/
├── migrations/20270102000100_sf_add_participants.sql   # new function + grants
└── tests/constraints/480_sf_add_participants.sql       # pgTAP

lib/
├── sinking-fund/participant-batch.ts                   # pure list logic (add, add all, cap, checks)
├── sinking-fund/messages.ts                            # batch toast and messages
└── validation/sinking-fund.ts                          # participantsSchema

app/actions/sinking-fund.ts                             # addParticipants action
components/sinking-fund/
├── dialogs/add-participant-dialog.tsx                  # rebuilt as list builder
├── dialogs/participant-entry-list.tsx                  # chips + typed-name rows
└── form-kit.tsx                                        # map new messages to rows
types/database.ts                                       # hand-add the function signature

tests/
├── unit/participant-batch.test.ts
├── unit/add-participant-dialog.test.tsx
└── e2e/sinking-fund-add-participants.spec.ts
```

**Structure Decision**: Extend the existing sinking-fund folders; the list rules are a pure module so they are unit-tested without rendering.

## Complexity Tracking

No constitution violations.
