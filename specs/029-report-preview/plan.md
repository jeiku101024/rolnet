# Implementation Plan: Report Preview Before Download

**Branch**: `029-report-preview` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/029-report-preview/spec.md`

## Summary

Add an optional "Preview" step to the four existing Excel downloads (Remittances report, monthly Sinking fund standings, monthly Expenses, year-end distribution). Every one of these workbooks is already built by a pure function into `SheetModel[]` (feature 014's sheet model) before it is zipped. The preview renders those same models as a plain table, so the preview and the file cannot disagree (FR-012). No new data source, schema, or dependency is needed: the browser-built reports (Remittances, Expenses) reuse the JSON they already fetch; the two server-built ones (standings, distribution) get a `view=json` variant of their existing route that returns the sheet models instead of the zipped bytes.

## Technical Context

**Language/Version**: TypeScript, Next.js (the repo's modified version; read `node_modules/next/dist/docs/` route-handler notes before touching routes), React client components.

**Primary Dependencies**: existing only: shadcn `base-nova` components (`Dialog`, `Select`, `SegmentedToggle`, `Button`, `Table` primitives), the feature 014 sheet model and workbook writer. No new libraries.

**Storage**: N/A. No migration, no pgTAP, no RLS change; previews are not stored.

**Testing**: Vitest unit tests (sheet-to-preview conversion, route JSON variants, consistency against the built workbook), Vitest component tests (preview states), Playwright e2e extending `tests/e2e/download-overlay.spec.ts`.

**Target Platform**: Phone-first web (360 px), also desktop; Cloudflare Workers via vinext (`corepack pnpm check`, `build:vinext`).

**Project Type**: Single Next.js web application (monolith).

**Performance Goals**: A typical preview appears in under 5 seconds (SC-003). A yearly all-units report (about 100 sheets) must stay responsive: only the selected sheet is rendered.

**Constraints**: Free Workers plan CPU limit, so the Workers never build the large workbooks; the preview does not change that (large reports stay browser-built). Every screen works at 360 px. No hex colors or arbitrary sizes in components. Money only via `lib/money/centavos.ts`.

**Scale/Scope**: About 100 units; one preview sheet is at most a few hundred rows (a month of daily remittance rows) or a few dozen participants.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|---|---|
| I. Free-tier sustainability | Pass. No new service or dependency. The preview adds one extra data fetch per press on the same routes; browser-built reports do their work in the browser as before. |
| II. Monolithic simplicity | Pass. One app; a pure converter and one shared component; the existing routes gain a query variant rather than new endpoints. |
| III. Data integrity and auditability | Pass. Read-only; no writes. Money stays in integer centavos until the sheet model's own peso conversion, and the preview formats only what the file formats. |
| IV. Mobile-first | Pass by design: only the table area scrolls sideways, sheet picker is a select on phones, checked at 360 px in the quickstart. |
| V. Compliance documents | Not affected. |
| Quality gates | No schema change, so no migration or `supabase test db`. Lint, typecheck, Vitest, and Playwright run at the end. |

**Post-design re-check (after Phase 1)**: Pass. The design adds no storage, no dependency, no endpoint beyond a query variant, and no money arithmetic.

## Project Structure

### Documentation (this feature)

```text
specs/029-report-preview/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── preview-routes.md      # the two route variants (standings, distribution)
│   └── preview-ui.md          # overlay states, component contract
├── checklists/requirements.md
└── tasks.md                   # created later by /speckit-tasks
```

### Source Code (repository root)

```text
lib/reports/
├── sheet-preview.ts           # NEW: SheetModel[] -> PreviewSheet[] (pure: format cells by style, classify rows, resolve merges and links)

lib/reports/periods.ts          # EDIT: add fromExcelSerial (inverse of excelSerial)

app/api/sinking-fund/standings/route.ts                     # EDIT: ?view=json returns { fileName, preparedAt, sheets }
app/api/sinking-fund/distributions/[id]/xlsx/route.ts       # EDIT: same variant

components/reports/
├── report-preview.tsx         # NEW: sheet picker + table + prepared-at note + empty state
├── download-card.tsx          # EDIT: Preview button, choices/preview views, Back, Download from preview
├── expenses-download-form.tsx # EDIT: same
├── standings-download-form.tsx# EDIT: same
└── distribution-preview.tsx   # NEW: opens the preview from the distribution dialog's button

components/forms/report-export-form.tsx                 # EDIT: move onto DownloadCard, supply a preview loader
components/sinking-fund/dialogs/distribution-details-dialog.tsx  # EDIT: add "Preview" beside the download link

tests/unit/                    # NEW: sheet-preview, routes json variants, preview-vs-workbook consistency
tests/e2e/download-overlay.spec.ts   # EDIT: preview scenarios
```

**Structure Decision**: Keep the existing single Next.js project layout. The conversion lives in `lib/reports` beside the sheet model it reads; the UI lives in `components/reports` beside the download card it extends.

## Design Notes

1. **One source of truth.** The preview never recomputes figures. It formats `Cell.v` using the style's `numFmt` (the same style table the file uses), so a change to a report's columns or rules shows in both.
2. **Browser-built reports** (Remittances, Expenses) fetch their existing JSON and call the existing sheet builders (`buildReportSheets(fromPayload(...))`, `buildExpensesSheets`), loaded by dynamic import as the download does. Preview and Download share one fetch-and-build function per form, so choices, validation, and error messages are identical (FR-013).
3. **Server-built reports** (standings, distribution) return `SheetModel`s as JSON from the same route and guard; a `SheetModel` is plain data, so no new shape is needed on the wire.
4. **Download from the preview** calls the card's existing download action, which rebuilds from the latest data (clarification, 2026-12-21). The preview shows its prepared-at time.
5. **Overlay size.** Previews need more room than the form. The card switches the dialog content to a wider variant while previewing; at 360 px it uses the full width, with only the table area scrolling sideways.

## Complexity Tracking

No constitution violations; nothing to justify.
