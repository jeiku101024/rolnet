# Implementation Plan: Whole-Peso Interest Shares

**Branch**: `023-whole-peso-interest-shares` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/023-whole-peso-interest-shares/spec.md`

## Summary

Feature 016 shares the Interest fund as `floor(fund × savings ÷ overall)` per participant, in centavos, and leaves the leftover in the fund. This feature changes the rule to **whole pesos with an exact total**: round each exact share down to a whole peso, then hand the unassigned pesos one at a time to the participants who lost the most to rounding (ties: larger savings, then name). If the fund holds centavos, the leftover under ₱1.00 is added to the largest saver's share (ties by name), so the shares always equal the full fund and nothing stays in it.

The rule lives in two mirrored places: the SQL function `sf_distribute_interest` (authoritative, new migration replaces it) and `proportionalShares` in `lib/sinking-fund/rules.ts` (preview and demo mode). Shares are then displayed without decimals in the Distribute pop-up, the distribution details, and the Excel download. No new table, column, page, or dependency.

## Technical Context

**Language/Version**: TypeScript (strict), Next.js (vinext on Cloudflare Workers), PostgreSQL via Supabase

**Primary Dependencies**: existing only (shadcn `base-nova`, feature 014 workbook writer). None added.

**Storage**: Supabase Postgres. No schema change. `sf_distributions` and `sf_distribution_participants` already hold centavo amounts; whole-peso shares are just multiples of 100. One new migration replaces the function body.

**Testing**: Vitest (`tests/unit/sinking-fund-rules.test.ts`, `sinking-fund-distribution-workbook.test.ts`), pgTAP (`supabase/tests/constraints/460_*`), Playwright (`tests/e2e/sinking-fund.spec.ts`, demo mode)

**Target Platform**: Mobile-first web app, 360 px minimum

**Project Type**: Single web application (monolith)

**Performance Goals**: Share calculation is O(n log n) over a handful of participants; no measurable impact

**Constraints**: Integer centavos only (no floats); `$$`-safe SQL edits; never edit a pushed migration; `types/database.ts` is hand-maintained and needs no change; no hex colors or arbitrary sizes

**Scale/Scope**: One function, one pure helper, three display spots, docs

## Constitution Check

| Principle | Status | Note |
|---|---|---|
| I. Free tier | Pass | No new service or dependency |
| II. Monolith | Pass | Same app and database |
| III. Integer centavos, audit, soft delete | Pass | Shares are integer centavos (multiples of 100 except the rare leftover-centavo share); existing audit event keeps `shares`, `total_centavos`, `remainder_centavos`; nothing deleted |
| IV. Mobile first | Pass | Only text in existing rows changes; no layout change |
| V. Compliance documents | N/A | |

Project rules: schema/functions change only via a new migration with pgTAP (done); `security definer` function keeps `require_owner()`; grants are kept because `create or replace` preserves them. Post-design re-check: still passes.

## Project Structure

### Documentation (this feature)

```text
specs/023-whole-peso-interest-shares/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/distribution-shares.md
└── tasks.md          # created by /speckit-tasks
```

### Source Code (repository root)

```text
supabase/
├── migrations/20261130000100_sf_whole_peso_shares.sql   # NEW: replaces sf_distribute_interest (same signature)
└── tests/constraints/460_sf_whole_peso_shares.sql       # NEW pgTAP

lib/
├── money/centavos.ts                    # + formatWholePesos (no decimals)
└── sinking-fund/
    ├── rules.ts                         # proportionalShares: whole pesos, largest-remainder, tie order; ShareInput gains name
    ├── demo-data.ts                     # pass names into proportionalShares
    └── distribution-workbook.ts         # share cells shown without decimals for whole-peso distributions

components/sinking-fund/dialogs/
├── distribute-dialog.tsx                # pass names; show shares and total as whole pesos
└── distribution-details-dialog.tsx      # shares without decimals when every share is whole

tests/
├── unit/sinking-fund-rules.test.ts      # replace centavo-leftover case; add largest-remainder cases
├── unit/sinking-fund-distribution-workbook.test.ts
└── e2e/sinking-fund.spec.ts

docs/DEVELOPMENT.md                      # "Sharing the Interest fund" paragraph updated
```

**Structure Decision**: Keep the rule in `rules.ts` beside the existing helper and mirror it in SQL, exactly as features 015 and 016 do. No new module.

## Complexity Tracking

None.
