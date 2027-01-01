# Implementation Plan: Free Disposition

**Branch**: `031-free-disposition` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/031-free-disposition/spec.md`

## Summary

Add a third remittance disposition, **Free**: a day with no rental, no payment, no allowance and no
deposit. On the Daily view card, choosing Free swaps the Rental figure for a green "Free" tag (the
Primary tag's look, in the existing `ok` green tokens) and shows Payment received as blocked. The
database owns the rules: a new enum value, a rental of ₱0.00 and allowance of ₱0.00 for Free rows, a
constraint that ties Free to a zero rental, and a payment guard that refuses any payment against a
Free remittance. Every other screen and report already derives balances from `due - paid`, so a
zero-due record reads as settled with no further change; those places only need the label. See
[research.md](research.md) for the decisions.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Next.js (this repo's version: read `node_modules/next/dist/docs/` before touching framework code), React 19, PostgreSQL 15 (Supabase)

**Primary Dependencies**: existing only: shadcn `base-nova` components, Tailwind tokens in `app/globals.css`, Zod, Supabase JS. No new dependency.

**Storage**: Supabase Postgres. Enum `remittance_disposition` gains `free`; `remittances` gains one check constraint; two trigger functions change. Two new migrations (enum value first, then rules), never an edit of a pushed file.

**Testing**: Vitest (`tests/unit`), Playwright (`tests/e2e`), pgTAP (`supabase/tests/constraints`, `supabase/tests/rls`). pgTAP runs against `rolnet-dev` through the rollback wrapper because there is no local Supabase; ask before running it.

**Target Platform**: Mobile-first web app on Cloudflare Workers (vinext), 360 px minimum viewport, light and dark themes.

**Project Type**: Single Next.js monolith with a Supabase database.

**Performance Goals**: No change. The card updates on the selection change with no network call.

**Constraints**: Free tier only; money in integer centavos through `lib/money/centavos.ts`; soft delete only; new functions start with no EXECUTE for `anon`/`authenticated` (this feature creates none); tokens only, no hex colors or arbitrary sizes in components.

**Scale/Scope**: One enum value, 2 migrations, about 12 source files, about 6 test files. No new screen.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | Notes |
|-----------|--------|-------|
| I. Free-Tier Sustainability | Pass | No new service or dependency. |
| II. Monolithic Simplicity | Pass | Uses the existing app and database; no new abstraction (one shared label/rule helper at most). |
| III. Data Integrity and Auditability | Pass | Free amounts are integer centavos (0). Migrations are ordered files. Rows keep timestamps, actor IDs and soft delete. A DB check and a payment guard enforce "Free has no payment" so a client can't bypass it. The Daily save stays a single insert (no payment write), so no multi-step write. |
| IV. Mobile-First | Pass | Tag and blocked field verified at 360 px in the plan's quickstart. |
| V. Compliance Documents | N/A | No document change. |
| Workflow gates | Pass | Schema change ships as migrations with pgTAP coverage; `types/database.ts` is hand-maintained and has no remittance enum to edit (verified, see research R7). |

No violations, so Complexity Tracking is empty.

**Post-design re-check (after Phase 1)**: Pass. The design adds no function and no grant; it replaces
two existing trigger functions with `create or replace`, which keeps their existing revokes.

## Project Structure

### Documentation (this feature)

```text
specs/031-free-disposition/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Phase 1: enum, constraint, trigger changes, derived values
├── quickstart.md        # Phase 1: how to prove it works
├── contracts/
│   └── free-disposition.md   # Phase 1: UI and server-action contract
├── checklists/
│   └── requirements.md
└── tasks.md             # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
supabase/
├── migrations/
│   ├── 20270101000100_remittance_disposition_free_enum.sql   # add enum value only
│   └── 20270101000200_free_disposition_rules.sql             # constraint, due/allowance, payment guard
└── tests/constraints/
    └── 470_free_disposition.sql                              # pgTAP

lib/
├── remittances/daily-board.ts        # Disposition type, dueFor()
├── validation/remittances.ts         # zod enums (2 places)
├── domain/resource-config.ts         # zod enum
├── pagination/search-specs.ts        # dispositionLabels (feeds List filter, search, dashboard)
└── demo/mode.ts                      # demo data includes a Free row

app/
├── actions/remittances.ts            # due for insert (2 places), refuse payment on Free
└── (operations)/remittances/[id]/page.tsx   # label, Free tag, hide payment form for Free

components/
├── remittances/
│   ├── daily-card.tsx                # option, Free tag, blocked payment, allowance/deposit
│   ├── free-tag.tsx                  # new: the green tag (beside driver-tag.tsx)
│   ├── balance-badge.tsx             # new optional `free` prop renders the Free tag instead of Paid
│   └── remittances-list.tsx          # label, tone
└── dashboard/recent-data-glimpse.tsx # label only (via dispositionLabels)

tests/
├── unit/                             # daily-board, daily-card, financials/labels, validation
└── e2e/                              # free day on a 360 px viewport
DESIGN.md                             # document the Free tag and blocked-field rule
docs/DEVELOPMENT.md                   # add the Free rule to the Remittances notes
```

**Structure Decision**: The existing single-app layout is kept. The tag lives in its own small
component next to `driver-tag.tsx`, which is where the Primary tag it copies already lives.

## Complexity Tracking

No constitution violations to justify.
