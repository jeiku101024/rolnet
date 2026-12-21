# Tasks: Report Preview Before Download

**Input**: Design documents in `specs/029-report-preview/` (plan.md, spec.md, research.md, data-model.md, contracts/preview-routes.md, contracts/preview-ui.md, quickstart.md)

**Prerequisites**: plan.md, spec.md. No migration, no schema, no pgTAP, no new dependency.

**Tests**: Included. The spec sets measurable outcomes (preview matches file, owner-only access, keyboard and error behavior) and the project's definition of done requires lint, typecheck and tests to pass.

**Format**: `- [ ] T### [P?] [Story?] Description with file path`. `[P]` = can run in parallel (different files, no unfinished dependency).

**Rules to keep in view**: money is integer centavos until the sheet model's own peso conversion; the preview formats only what the file formats and does no money arithmetic; no hex colors or arbitrary sizes in components (tokens only); no new component or animation libraries; every screen works at 360 px; read `node_modules/next/dist/docs/` before editing a route (AGENTS.md); the preview writes nothing and records nothing.

**Story map** (spec numbering): US1 Remittances (P1), US2 Standings (P2), US3 Expenses (P2), US5 Consistent mobile-friendly preview (P2), US4 Year-end distribution (P3).

## Phase 1: Setup

- [x] T001 Confirm branch `029-report-preview` is checked out and run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test` once to record the baseline; note any pre-existing failures for the PR description.
- [x] T002 Read the route-handler guides in `node_modules/next/dist/docs/` (GET handlers, dynamic behavior, `connection()`), per AGENTS.md, before editing the routes in T016 and T028.

## Phase 2: Foundational (blocks all user stories)

- [x] T003 [P] Add `fromExcelSerial(serial: number): string` (returns `YYYY-MM-DD`, the exact inverse of `excelSerial`) to `lib/reports/periods.ts`, and add its round-trip test to `tests/unit/report-periods.test.ts` (dates around month ends, leap day, and year boundaries).
- [x] T004 Create `lib/reports/sheet-preview.ts` exporting `sheetsToPreview(sheets: SheetModel[]): PreviewSheet[]` and the types `PreviewSheet`, `PreviewRow`, `PreviewCell` exactly as in data-model.md. `PreviewRow.kind` is one of `"title" | "subtitle" | "note" | "header" | "data" | "subtotal" | "total" | "empty-line"`, classified from the cells' style names (`title`, `subtitle`, `note`, `head*`, `sub*`, `grand*`, `lineLabelItalic` for the empty line, everything else data). `PreviewCell.text` is formatted from `Cell.v` and `styleDefs[cell.s].numFmt` (feature 014's `styleDefs` in `lib/reports/xlsx.ts`): `CENTS_FORMAT` two decimals with grouping, `AMOUNT_FORMAT` and `WHOLE_FORMAT` no decimals, zero shown as "-" only where the format shows "-", `OVERDUE_FORMAT` appends " Overdue" with `tone: "overdue"`, negative amounts `tone: "negative"`, date formats via `fromExcelSerial` (`DATE_FORMAT` "Mon, Nov 3", `SHORT_DATE_FORMAT` "Nov 3", `MONTH_FORMAT` the month name), text unchanged, `null` empty. Formula cells use their cached `v`. `align` comes from the style's `h`; a band merged by `SheetModel.merges` becomes one cell with `span` equal to its width; `SheetModel.hyperlinks` become `linkTo` on the cell. Also export `ReportPreview` (`fileName`, `preparedAt`, `sheets`) and `PreviewLoadResult` (`{ ok: true; preview: ReportPreview } | { ok: false; message: string }`) for T006 and T008. Invariants: sheet names and order equal the model's; no field holds centavos.
- [x] T005 [P] Write `tests/unit/sheet-preview.test.ts`: per-format display text (cents, whole pesos, "-" for zero, negative, overdue word and tone, the three date formats), row-kind classification on a standings sheet and a unit remittance sheet, merged title band span, summary-sheet link targets, a model with no data rows still yields its title band and empty line, and the sheet name list equals the model's.
- [x] T006 Create `components/reports/report-preview.tsx` (client) rendering a `ReportPreview` (`fileName`, `preparedAt`, `sheets`): heading with the title band text and "Prepared at HH:MM"; the sheet picker (a labelled `Select` at every screen size, shown only when there is more than one sheet; `SegmentedToggle` is a button group without tab semantics and is not used); only the selected sheet rendered as a real `table` with a caption, `th scope="col"` header cells, `colSpan` bands, a sticky header row, and a scroll container that is the only element scrolling sideways; "Overdue" and negative tones through existing danger tokens with the word kept; internal links as buttons that switch sheet; the empty message "Nothing to report for these choices." when no sheet has data rows; the footnote "This shows the report's contents, not how it will print." Tokens only, no hex or arbitrary sizes. Per contracts/preview-ui.md.
- [x] T007 [P] Write `tests/unit/report-preview.test.tsx` (Testing Library): picker lists the sheet names in order, switching sheets changes the table, only one sheet's rows are in the DOM, header cells have `scope="col"`, overdue cells show the word, link cells switch sheet, empty message, prepared-at and footnote render.
- [x] T008 Extend `components/reports/download-card.tsx`: add an optional `loadPreview: () => Promise<{ ok: true; preview: ReportPreview } | { ok: false; message: string }>` prop. When given, the choices view shows **Preview** (outline) beside **Download .xlsx**; both are disabled while either is pending; pending label "Preparing preview…". On success the card switches to a preview view (heading focus, `ReportPreview`, footer **Back** and **Download .xlsx**); on failure it stays on the choices, shows the plain-language message and Retry, selections kept. Back returns to the choices. Download from the preview runs the existing `onDownload` and its status line shows in the preview view. Without `loadPreview` the card behaves exactly as today. The children (fields) are hidden, not owned, while previewing, so the parent form keeps all selections.
- [x] T009 Widen the overlay while previewing without editing `components/ui/dialog.tsx` (research R8 settled: `DialogContent` already takes `className`, and `cn` lets `max-w-4xl` replace `max-w-lg`). In `components/reports/download-report-button.tsx` add a small context (`DownloadOverlayContext` with `setWide(boolean)`) and apply `max-w-4xl` to `DialogContent` while wide; `DownloadCard` calls `setWide(true)` in the preview view and `setWide(false)` on Back and on unmount. At 360 px the dialog keeps its inset of 16 px.
- [x] T010 [P] Extend `tests/unit/download-card-states.test.tsx` and `tests/unit/download-report-button.test.tsx`: Preview button appears only when `loadPreview` is given; success switches views; failure stays on choices with the error and Retry; Back restores the choices; Download from the preview calls `onDownload`; buttons disabled while pending; the dialog gets the wide class only in the preview view; closing and reopening resets to the choices.

**Checkpoint**: converter, preview component, card step and wide overlay exist and are tested; story phases can start.

## Phase 3: User Story 1 - Preview a remittance report (P1) - MVP

**Goal**: Preview Weekly, Monthly or Yearly remittance reports (all units or one unit) before downloading.

**Independent Test**: On Remittances, open the overlay, preview each period type for All units and one unit, step through every sheet, then download from the preview and compare every figure with the file.

- [x] T011 [US1] Refactor `components/forms/report-export-form.tsx` onto `DownloadCard` (`components/reports/download-card.tsx`) instead of its own `FormPanel` and footer, with no change to fields, validation, messages, unit loading or download behavior; all state stays in `ReportExportForm` so Back keeps selections. Extract one function `loadPayload()` that validates the choices (same messages: "Choose a date in the week to report.", "Choose the unit to report on."), calls `/api/reports/{kind}`, and returns the `ReportPayload` or the same plain-language failure used today; the existing download and the new preview both call it (FR-013).
- [x] T012 [US1] In the same file pass `loadPreview` to `DownloadCard`: call `loadPayload()`, then dynamic-import `@/lib/reports/build-report` and `@/lib/reports/report-payload` and return `{ fileName: payload.fileName, preparedAt: new Date().toISOString(), sheets: sheetsToPreview([...buildReportSheets(fromPayload(payload))]) }`. Do not build the .xlsx bytes for a preview (FR-007).
- [x] T013 [P] [US1] Update `tests/unit/report-export-overlay.test.tsx` so the existing download scenarios still pass after T011, and add: Preview with each period type renders the sheet picker and title band; an incomplete period shows the same validation message as Download; a failed request keeps the choices and offers Retry; a 401 or 403 from the data request shows its plain message and keeps the user on the choices (FR-011); Back keeps the selections; Download from the preview calls the download path.
- [x] T014 [P] [US1] Write `tests/unit/report-preview-consistency.test.ts` for SC-001 on remittances: for weekly, monthly and yearly, all units and one unit, built from the mock data used in `tests/unit/report-mock-data.test.ts`, assert `sheetsToPreview(buildReportSheets(...))` has the same sheet names and order as `buildPayloadWorkbook`'s sheets, and compare every cell's preview text with a checked-in golden list of expected display strings (added to `tests/fixtures/report-golden.json` style fixtures, written by hand from the file's number formats, not produced by `sheetsToPreview`) so the test cannot agree with the formatter by construction.
- [x] T015 [US1] Add Remittances scenarios to `tests/e2e/download-overlay.spec.ts`: Preview and Download .xlsx both present; Preview a monthly report shows the title band and sheets; Back keeps choices; a permission-less user sees no button; Download from the preview saves a file whose name matches the preview's `fileName`.

**Checkpoint**: Remittances preview works end to end (MVP).

## Phase 4: User Story 2 - Preview the monthly standings (P2)

**Goal**: The owner previews the ranked standings table before saving.

**Independent Test**: Preview a past month and the current month; check as-of date, ranking, Overdue marking and totals; download from the preview and compare with the file.

- [x] T016 [US2] Edit `app/api/sinking-fund/standings/route.ts`: when `view=json`, build the model with `buildStandingsSheet(await loadStandings(asOf), { month, asOf, isCurrentMonth })` (same guard, same month validation, same `connection()` placement) and return `NextResponse.json({ fileName: standingsFileName(month), preparedAt: new Date().toISOString(), sheets: [sheet] }, { headers: { "cache-control": "no-store" } })`. Any other `view` value returns 400 `INVALID_QUERY` "Choose a valid view."; with no `view` the file response is unchanged. Per contracts/preview-routes.md.
- [x] T017 [P] [US2] Extend `tests/unit/sinking-fund-standings-route.test.ts`: `view=json` returns the same sheet the file route builds for the same input (compare against `buildStandingsSheet`); 401, 403 (not approved), 403 (not owner) and 400 (bad month, bad view) match the file request; the no-`view` response is still the .xlsx.
- [x] T018 [US2] Edit `components/reports/standings-download-form.tsx`: add `loadPreview` that fetches `/api/sinking-fund/standings?month=${key}&view=json`, uses `failureMessage` for errors, and maps the response through `sheetsToPreview`; reuse the same month-range clamp as the download so both use one `key`.
- [x] T019 [P] [US2] Write `tests/unit/standings-preview-consistency.test.ts` (SC-001 for standings): ranks, tie order, "Overdue" tone and totals row in `sheetsToPreview(buildStandingsSheet(...))` equal the values in the sheet model; a participant with no savings has no rank text.
- [x] T020 [US2] Add standings scenarios to `tests/e2e/download-overlay.spec.ts`: owner previews the current month and sees the "as of" text and totals row; non-owner has no button.

**Checkpoint**: US1 and US2 work independently.

## Phase 5: User Story 3 - Preview the monthly Expenses workbook (P2)

**Goal**: Any user on Expenses previews each unit's month before saving.

**Independent Test**: Preview a month with an empty unit and an archived unit with expenses; check sheet order, rows, totals and the "No expenses" line; download from the preview and compare.

- [x] T021 [US3] Edit `components/reports/expenses-download-form.tsx`: add `loadPreview` that fetches `/api/expenses/month?month=${year}-${chosenMonth}` (the route is unchanged), dynamic-imports `@/lib/expenses/month-workbook`, and returns `sheetsToPreview([...buildExpensesSheets(payload)])` with `fileName: payload.fileName`; share one `loadPayload()` with the download so errors match. Add a test in `tests/unit/expenses-month-route.test.ts` style for the card: a 401 or 403 shows the plain message and keeps the user on the choices (FR-011).
- [x] T022 [P] [US3] Write `tests/unit/expenses-preview-consistency.test.ts`: sheet names and natural order (ROLNET-2 before ROLNET-10), the "No expenses for …" line and total 0 for an empty unit, the archived unit with expenses included, rows oldest first, "N/A" for Others in Last replaced, and preview texts equal the model's displayed values.
- [x] T023 [US3] Add Expenses scenarios to `tests/e2e/download-overlay.spec.ts`: Preview, switch to an empty unit's sheet, Back, Download from the preview.

**Checkpoint**: US1, US2 and US3 work independently.

## Phase 6: User Story 5 - Consistent, mobile-friendly preview (P2)

**Goal**: The preview behaves the same on every page, reads at 360 px, and handles slow or failed loads.

**Independent Test**: At 360 px and desktop width, preview each report by keyboard and touch, with a slow and a failing request and a very wide table.

- [x] T024 [US5] Review `components/reports/report-preview.tsx` and `download-card.tsx` against contracts/preview-ui.md and fix gaps: focus moves to the preview heading on entering the preview and to the first field on Back; only the table scroll container scrolls sideways at 360 px (no page or dialog horizontal scroll); a very long name or note wraps within its column; dark mode uses tokens only.
- [x] T025 [P] [US5] Extend `tests/e2e/accessibility-mobile.spec.ts` (or add to `tests/e2e/download-overlay.spec.ts`): at a 360 px viewport open the Remittances preview of a yearly all-units report and assert `document.documentElement.scrollWidth <= innerWidth`, the table container is the scrolling element, and Escape closes the overlay and returns focus to the opening button.
- [x] T026 [P] [US5] Add e2e failure cases to `tests/e2e/download-overlay.spec.ts`: route the preview request to a 500 and assert the message, Retry, overlay still open and selections kept; delay the request and assert both buttons are disabled and cannot trigger a second request; a retry succeeds once the route is restored.
- [ ] T027 [US5] Dark-mode and keyboard pass: tab through choices, Preview, picker, table region (focusable scroll container with an accessible name), Back and Download in both color schemes; fix any contrast or focus-ring issue with token classes only.

**Checkpoint**: Every preview meets the shared bar.

## Phase 7: User Story 4 - Preview the year-end distribution (P3)

**Goal**: The owner previews the year-end distribution workbook from the distribution details.

**Independent Test**: Open a distribution's details, preview it, compare with the table in the dialog and the downloaded file.

- [x] T028 [US4] Edit `app/api/sinking-fund/distributions/[id]/xlsx/route.ts`: when `view=json`, return `{ fileName: distributionFileName(detail.distribution), preparedAt, sheets: [buildDistributionSheet(detail)] }` with `cache-control: no-store`, behind the same owner guard, UUID check and 404; other `view` values return 400 `INVALID_QUERY`; no `view` leaves the file response unchanged. Per contracts/preview-routes.md.
- [x] T029 [P] [US4] Add tests to a new `tests/unit/sinking-fund-distribution-route.test.ts`: `view=json` equals `buildDistributionSheet(detail)`; 401, 403 (not owner), 400 (bad id, bad view) and 404 match the file request; the no-`view` response is still the .xlsx.
- [x] T030 [US4] Create `components/reports/distribution-preview.tsx` (client): a **Preview** button that fetches `/api/sinking-fund/distributions/${id}/xlsx?view=json`, shows a loading state, and opens a second `Dialog` holding `ReportPreview` with footer **Close** and a **Download .xlsx** link to the existing file URL; on failure shows the plain-language message with Retry and no dialog.
- [x] T031 [US4] Edit `components/sinking-fund/dialogs/distribution-details-dialog.tsx` to render `DistributionPreview` beside "Download year-end distribution (Excel)"; the download link is unchanged.
- [x] T032 [P] [US4] Write `tests/unit/distribution-preview-consistency.test.ts`: the preview's participant rows and totals equal the model's (including "Not recorded" and the whole-peso versus centavo share formats from feature 023) and, for a voided distribution, the title shows "(VOIDED)".
- [x] T033 [US4] Add a distribution scenario to `tests/e2e/sinking-fund.spec.ts`: open details, Preview, compare a participant row with the dialog's list, close, and confirm the download link still works.

**Checkpoint**: All four downloads have a preview.

## Phase 8: Polish and cross-cutting

- [x] T034 [P] Extend the SC-003 timing check in `tests/unit/report-benchmark.test.ts` to include `sheetsToPreview` for the yearly all-units fixture (about 100 sheets) and assert it stays well under the 5-second preview target.
- [x] T035 [P] Update `docs/DEVELOPMENT.md` where it describes the report downloads: one short paragraph on the Preview step, that previews render the same sheet models as the files, and the `view=json` variants of the two server-built routes.
- [ ] T036 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`, `corepack pnpm check` and `corepack pnpm build:vinext`; fix any failure. No `supabase test db` run is needed (no schema change).
- [ ] T037 Run the quickstart.md walkthrough at 360 px and desktop width on the `:3000` dev server (verify with Playwright, since a hidden Browser pane does not hydrate); also count the interactions from opening the overlay to a visible preview (SC-002, at most 2), time the yearly all-units preview end to end including the data request (SC-003), and list the client walkthrough (SC-007) as a manual step for the owner; record the result in `specs/029-report-preview/quickstart.md` under a short "Run log" heading, with anything not verified named.

## Dependencies and execution order

- **Phase 1** first; **Phase 2** blocks every story. Inside Phase 2: T003 before T004; T004 before T005 and T006; T006 before T007 and T008; T008 before T009 and T010.
- **US1 (Phase 3)** needs Phase 2. T011 before T012, T013, T014 can start once T004 exists, T015 after T012.
- **US2, US3, US4** each need only Phase 2 and can run in parallel with each other and with US1 (different files). Within a story: route before form before e2e.
- **US5 (Phase 6)** is a review and test pass: start after at least US1 is done; T025 to T027 need the components from Phase 2 plus one story.
- **Polish** after the stories you intend to ship.
- Shared file note: T015, T020, T023, T026 and T025 all touch `tests/e2e/download-overlay.spec.ts`; do them in order, not in parallel.

## Parallel example

After Phase 2: one person takes US1 (T011 to T015), another takes US2 (T016 to T020), a third takes US3 and US4 routes (T021, T028, T030); their source files do not overlap. T005, T007 and T010 (unit tests for different files) also run in parallel with each other.

## Implementation strategy

- **MVP**: Phases 1 and 2, then US1 (Remittances). That delivers the preview step end to end for the most used report. Stop and validate with the quickstart's Remittances section.
- **Incremental**: add US2, US3, then the US5 pass, then US4; each adds one report without changing the others.
- **Cut line**: if the client wants only the three overlay downloads, drop Phase 7 (T028 to T033); nothing else depends on it.
