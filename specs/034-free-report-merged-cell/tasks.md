# Tasks: Free day merged cell in reports

**Input**: `specs/034-free-report-merged-cell/` (spec, plan, research, data-model, contracts, quickstart)
**Tests**: included (plan R6). No schema change, so no pgTAP.

## Phase 1: Setup

- [x] T001 Add named style `freeMerged` (light gray fill, dark bold text, centered, same bottom border as data rows) to `styleDefs` in `lib/reports/xlsx.ts`

## Phase 2: Foundational

- [x] T002 Change `dailySheet(sheetName, rows, merges)` call path in `lib/reports/report-layout.ts` so `dailyBlock` can return per-row merge refs that are appended to `header.merges` for Monthly and Weekly sheets (Yearly untouched)

## Phase 3: User Story 1 - Free day reads as one merged "FREE" cell (P1)

**Goal**: Free days show Date, Driver, then one merged C:E cell "FREE". **Independent test**: build a Monthly and Weekly sheet with a zero-rental day; row has merge `C{r}:E{r}`, text "FREE", style `freeMerged`.

- [x] T003 [US1] In `dailyBlock` (`lib/reports/report-layout.ts`), when `rentalCentavos === 0` emit `[date, driver, {v:"FREE", s:"freeMerged"}, {v:null, s:"freeMerged"}, {v:null, s:"freeMerged"}]`, omit the `C-E` deposit formula, and push merge `C{rows.length+1}:E{rows.length+1}`; non-Free and unrecorded days unchanged
- [x] T004 [P] [US1] Add layout tests in `tests/unit/report-layout.test.ts`: merge ref, "FREE" text, style, unrecorded day plain, Weekly and Monthly, Yearly unchanged, no-Free-day sheet unchanged

## Phase 4: User Story 2 - Totals stay correct (P1)

**Independent test**: subtotal/GRAND TOTAL/All units values equal those with the Free day treated as 0.

- [x] T005 [US2] Verify subtotal `SUM` formulas and cached totals in `lib/reports/report-layout.ts` are unchanged with Free rows (SUM ignores text); adjust only if a formula references the removed deposit cells
- [x] T006 [P] [US2] Add totals-parity tests in `tests/unit/report-layout.test.ts` (subtotal, grand total, All units links)
- [x] T007 [US2] Update the zero-rental sample row in `tests/unit/report-golden.test.ts` to a non-zero rental so `tests/fixtures/report-golden.json` hash stays identical; do NOT regenerate the fixture

## Phase 5: User Story 3 - Preview matches the file (P2)

**Independent test**: preview of a Free day shows one centered gray "FREE" cell spanning three columns at 360 px.

- [x] T008 [US3] In `lib/reports/sheet-preview.ts` support `"center"` alignment and a `"free"` tone for cells styled `freeMerged`
- [x] T009 [US3] In `components/reports/report-preview.tsx` style the free tone with existing tokens (`bg-muted text-foreground font-semibold text-center`), no hex or arbitrary sizes
- [x] T010 [P] [US3] Add preview test in the existing report preview unit test file under `tests/unit/` (colSpan 3, text "FREE", center, free tone)

## Phase 6: Polish

- [x] T011 [P] Document the Free report cell in `DESIGN.md` and `docs/DEVELOPMENT.md` (Reports notes)
- [x] T012 Run `corepack pnpm exec vitest run`, lint on changed files, and typecheck; walk through `specs/034-free-report-merged-cell/quickstart.md`

## Dependencies

T001 → T002 → T003 → (T004, T005, T006, T007) ; T008 → T009 → T010 ; T011, T012 last. US1 and US2 share `report-layout.ts`; US3 depends only on T001.

## Parallel example

After T003: T004, T006 and T008 can run together (different files).

## Strategy

MVP = Phases 1-3 (file shows merged FREE); then totals verification, then preview.
