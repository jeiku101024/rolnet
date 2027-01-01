# Implementation Plan: Unit Name on Expenses and Overall Monthly Expenses Download

**Branch**: `032-expense-unit-name-overall` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/032-expense-unit-name-overall/spec.md`

## Summary

Two small changes on the Expenses page. (1) Show the unit's existing "Unit name" (e.g. ROLNET-1) next to body and plate number in the Add/Edit expense Unit choice, and in the list's Unit column, the unit filter and the delete confirmation; make the list search match the name. (2) Add an opt-in "Include an overall sheet for all units" checkbox to the monthly Expenses download. When on, the workbook gets an extra first sheet, **All units**, with each unit's total, a fleet-wide by-category breakdown and a grand total, all as live formulas. No schema, API or migration change: the month payload already carries every unit and every expense, so the browser builds the extra sheet. See [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Next.js (this repo's version: read `node_modules/next/dist/docs/` before touching framework code), React 19

**Primary Dependencies**: existing only: shadcn `base-nova` components (`components/ui/checkbox.tsx`), the feature 014/019 workbook writer (`lib/reports/xlsx.ts`). No new dependency.

**Storage**: None changed. `units.name` already exists and is required. No migration, no `types/database.ts` edit.

**Testing**: Vitest (`tests/unit`), Playwright (`tests/e2e`). No pgTAP, since there is no schema change.

**Target Platform**: Mobile-first web app on Cloudflare Workers (vinext), 360 px minimum viewport.

**Project Type**: Single Next.js monolith.

**Performance Goals**: No change to the server route. The extra sheet is one small sheet built in the browser (units and 8 categories), well under the existing per-unit cost.

**Constraints**: Free tier only; money in integer centavos (sums in centavos, written as pesos like the other sheets); text as inline strings so "=" names are never evaluated; tokens only, no hex colors or arbitrary sizes.

**Scale/Scope**: about 8 source files, about 4 test files. No new screen.

## Constitution Check

| Principle | Result | Notes |
|-----------|--------|-------|
| I. Free-Tier Sustainability | Pass | No service or dependency added; build stays in the browser. |
| II. Monolithic Simplicity | Pass | Reuses the existing route, payload and workbook writer. One small label helper. |
| III. Data Integrity and Auditability | Pass | Read-only feature. Totals are integer-centavo sums; the grand total is cross-checked against both the unit and category sums. |
| IV. Mobile-First | Pass | Longer unit text wraps; checkbox row is full-width; verified at 360 px in the quickstart. |
| V. Compliance Documents | N/A | |
| Workflow gates | Pass | No schema, RLS or SQL function change. |

No violations. **Post-design re-check**: Pass; the design adds nothing beyond the table above.

## Project Structure

### Documentation (this feature)

```text
specs/032-expense-unit-name-overall/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── expense-unit-display.md
│   └── overall-sheet.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
lib/expenses/
├── unit-label.ts            # NEW: unitLabel() for the dropdown, filter and dialogs
├── month-workbook.ts        # buildOverallSheet(); buildExpensesSheets/Workbook take { overall }
components/expenses/
├── expense-form-fields.tsx  # Unit option text; ExpenseUnitOption gains name
├── expense-dialog.tsx       # EditableExpense.units gains name
├── delete-expense-dialog.tsx# Unit line shows the name
components/reports/expenses-download-form.tsx   # checkbox, default off
app/(operations)/expenses/page.tsx              # select name, Unit cell, filter labels, demo search text
lib/pagination/search-specs.ts                  # expenses also match units.name
tests/unit/                                     # label, list cell, workbook, dialogs
tests/e2e/expenses-unit-name-overall.spec.ts    # dropdown, list, search, download option
```

**Structure Decision**: Edit in place. No new route or payload field: the overall sheet is derived from the existing month payload in the browser.

## Complexity Tracking

No violations to justify.
