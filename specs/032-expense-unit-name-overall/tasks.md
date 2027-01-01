# Tasks: Unit Name on Expenses and Overall Monthly Expenses Download

**Input**: Design documents from `/specs/032-expense-unit-name-overall/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/expense-unit-display.md](contracts/expense-unit-display.md), [contracts/overall-sheet.md](contracts/overall-sheet.md), [quickstart.md](quickstart.md)

**Tests**: Included. The project's done rule requires lint, typecheck and tests. No schema change, so no pgTAP and no database push.

**Organization**: Grouped by user story. US1 is the MVP.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1, US2 or US3 from the spec
- Money is integer centavos; format only with `lib/money/centavos.ts`. No hex colors or arbitrary sizes in components. Every screen works at 360 px.

## Phase 1: Setup

- [X] T001 Read `DESIGN.md` (table and form rules), the Next.js guide in `node_modules/next/dist/docs/` for anything touching `app/(operations)/expenses/page.tsx`, and `docs/DEVELOPMENT.md` Expenses notes; note anything that conflicts with the plan.

---

## Phase 2: Foundational (blocks US1 and US2)

**Purpose**: The shared label helper every unit display uses.

- [X] T002 Create `lib/expenses/unit-label.ts` exporting `unitLabel(unit: { name: string; body_number: string; plate_number: string }): string` returning `"{name} · Body {body_number} · {plate_number}"` (separator " · "), and `unitShortLabel(unit)` returning `"{name} · Body {body_number}"`. Pure, no React.
- [X] T003 [P] Create `tests/unit/unit-label.test.ts`: full label, short label, and a name starting with "=" is returned as plain text unchanged.

**Checkpoint**: label helper ready.

---

## Phase 3: User Story 1 - Unit name in the expense Unit choice (Priority: P1) MVP

**Goal**: Add/Edit expense Unit choice shows name, body number and plate number (FR-001, FR-002, FR-006).

**Independent Test**: Open Add expense; each option reads `ROLNET-1 · Body 0607 · TRB 4137`; edit an expense on an archived unit and it shows the name with `(archived)`.

- [X] T004 [US1] In `components/expenses/expense-form-fields.tsx` add `name: string` to `ExpenseUnitOption` (line 9) and render options with `unitLabel(unit)`; the archived option renders `{unitLabel(archivedUnit)} (archived)` and stays `disabled`.
- [X] T005 [US1] In `components/expenses/expense-dialog.tsx` add `name: string` to `EditableExpense.units` (line 31) so `archivedUnit` carries the name.
- [X] T006 [US1] In `app/(operations)/expenses/page.tsx` select `name` in the units query (`id, name, body_number, plate_number, archived`), pass it into `activeUnits`, and into the `editable` expense `units` object.
- [X] T007 [P] [US1] Update `tests/unit/expense-dialogs.test.tsx`: options render the full label with the name; an archived unit's option includes the name and "(archived)" and is disabled.

**Checkpoint**: US1 works alone.

---

## Phase 4: User Story 2 - Unit name in the expenses list (Priority: P1)

**Goal**: List rows, Unit filter, delete confirmation and search use the name (FR-003, FR-004, FR-005).

**Independent Test**: Each list row shows `ROLNET-1` with `Body 0607` beneath; searching `ROLNET-1` and `0607` both keep that unit's rows; the unit link still opens the unit.

- [X] T008 [US2] In `app/(operations)/expenses/page.tsx` change the Unit cell (line ~104): show `unit.name` as the label (owner: `Link` to `/units/{unit_id}` with the existing `muted-link font-semibold`; others: `span`) with `<span className="block text-xs text-muted">Body {unit.body_number}</span>` beneath (use the existing muted token class, no hex). Keep the `"Unit"` fallback when no unit.
- [X] T009 [US2] In `app/(operations)/expenses/page.tsx` change the Unit filter options (line ~46) to `unitShortLabel(unit)`: add `name` to the `allUnits` type. In the demo branch add `one(expense.units)?.name` to `textOf` (line ~58).
- [X] T010 [P] [US2] In `lib/pagination/search-specs.ts` give the `expenses` spec a second related link `{ table: "units", column: "name", foreignKey: "unit_id" }` next to `unitLink` (`findRelatedIds` already merges ids by foreign key).
- [X] T011 [P] [US2] In `components/expenses/delete-expense-dialog.tsx` (line 45) show the Unit line as `unitShortLabel(expense.units)` when present.
- [X] T012 [P] [US2] Tests: extend `tests/unit/expense-dialogs.test.tsx` for the delete dialog Unit line; add `tests/unit/expense-search-spec.test.ts` asserting the expenses spec has related links on `units.body_number` and `units.name` for `unit_id`, and `buildSearchFilter` ORs ids from both.

**Checkpoint**: US1 and US2 work.

---

## Phase 5: User Story 3 - Overall monthly expenses sheet (Priority: P2)

**Goal**: Opt-in `All units` sheet in the monthly download with per-unit totals, by-category breakdown and grand total (FR-007 to FR-011).

**Independent Test**: Download a month with the box checked; sheet 1 is `All units`, unit total = category total = sum of the unit sheets' totals; unchecked gives today's workbook.

- [X] T013 [US3] In `lib/expenses/month-workbook.ts` add `export function buildOverallSheet(payload: ExpensesMonthPayload): SheetModel` per `contracts/overall-sheet.md`: name `All units`, same `columns`/styles/landscape settings; title band `All units  ·  Expenses  ·  {monthLabel}`; subtitle `{n} expense(s)  ·  Total {formatPesos}`; "By unit" section (header `Unit | Expenses | Amount`, every `payload.units` row in order with count and amount, zero rows included, `Total` row with `SUM` formula); "By category" section over all 8 `expenseCategoryOptions` in order (labels from `expenseCategoryLabels`, Others one row, zero rows included, `Total` row with `SUM`); "No expenses for {monthLabel}" line when none. Sum integer centavos first, write pesos (`/ 100`); unit names as inline text (never formulas).
- [X] T014 [US3] In `lib/expenses/month-workbook.ts` change `buildExpensesSheets(payload, options?: { overall?: boolean })` to yield `buildOverallSheet(payload)` first when `overall` is true and then the unchanged per-unit sheets; change `buildExpensesWorkbook(payload, options?)` to pass it through. Default (no options) output MUST stay identical to today (FR-011). Use `sheetNames()` as today (it already reserves "All units").
- [X] T015 [US3] In `components/reports/expenses-download-form.tsx` add a `Checkbox` (`components/ui/checkbox.tsx`) in a `<label>` row "Include an overall sheet for all units", default unchecked, full-width and wrapping at 360 px; pass `{ overall }` to `buildExpensesWorkbook`. The fetch URL is unchanged.
- [X] T016 [P] [US3] Extend `tests/unit/expenses-month-workbook.test.ts`: (a) without options the sheet list equals today's (no `All units`); (b) with `overall` the first sheet is `All units` followed by the unit sheets; (c) grand total equals the sum of unit totals and the sum of the 8 category totals and the sum of all `amountCentavos` (centavo-exact, include an archived-unit expense and a unit with zero expenses); (d) a month with no expenses still builds with 0.00 totals and the "No expenses" line; (e) a unit named `=SUM(A1)` stays text; (f) a unit named "All units" yields distinct sheet names.
- [X] T017 [P] [US3] Add a unit test for `components/reports/expenses-download-form.tsx` in `tests/unit/expenses-download-form.test.tsx` (or the closest existing download-form test): the checkbox is unchecked by default and is labelled; checking it makes the build receive `{ overall: true }`.

**Checkpoint**: all stories work.

---

## Phase 6: Polish and Cross-Cutting

- [X] T018 [P] Add `tests/e2e/expenses-unit-name-overall.spec.ts` (Playwright, demo mode, 360 px viewport): dropdown options show the name, list Unit cell shows name and body number, search by name and by body number, download dialog shows the unchecked box and the download succeeds with it checked.
- [X] T019 [P] Update `docs/DEVELOPMENT.md` Expenses notes (unit name display and the optional `All units` sheet) and the `DESIGN.md` table note only if the two-line Unit cell adds a pattern not already documented.
- [X] T020 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e -- expenses-unit-name-overall`; fix failures.
- [X] T021 Walk through `quickstart.md` in the live dev server (`corepack pnpm dev`, :3000) including the 360 px pass; record the result in `specs/032-expense-unit-name-overall/quickstart.md` only if a step needed a change.

---

## Dependencies and Order

- Phase 1 then Phase 2 (T002 blocks T004, T008, T009, T011).
- US1 (T004 to T007) and US2 (T008 to T012) both edit `app/(operations)/expenses/page.tsx` (T006, T008, T009): do those three in order, not in parallel. Other tasks are independent files.
- US3 (T013 to T017) does not depend on US1/US2 and may run in parallel with them; T014 needs T013, T015 needs T014.
- Phase 6 after all stories.

## Parallel Examples

- After T002: T003, T007, T010, T011 (different files).
- US3 (T013 to T015) can proceed while US1/US2 run; T016 and T017 in parallel once T014/T015 land.

## Implementation Strategy

1. **MVP**: Phases 1 and 2, then US1 (T001 to T007): the dropdown shows the name. Validate and stop if needed.
2. Add US2 (list, filter, search, delete dialog).
3. Add US3 (overall sheet) as the last increment.
4. Polish, full checks, quickstart walkthrough.
