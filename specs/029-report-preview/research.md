# Research: Report Preview Before Download

No `NEEDS CLARIFICATION` remained in the Technical Context; the decisions below record what the codebase review settled.

## R1. What the preview renders

- **Decision**: Render the existing `SheetModel[]` (lib/reports/xlsx.ts) through a pure converter into a plain table.
- **Rationale**: All four workbooks are built by pure functions into `SheetModel[]` before zipping: `buildReportSheets` (014), `buildStandingsSheet` (019), `buildExpensesSheets` (019), `buildDistributionSheet` (016). Rendering the same models makes the preview consistent with the file by construction (FR-012, SC-001) and needs no second definition of columns, totals or ordering.
- **Alternatives**: (a) A second, UI-only data shaping per report: duplicates rules and can drift. (b) Parse the produced .xlsx back for display: heavy, needs a reader dependency, no benefit over using the model. (c) Render an image or PDF: not accessible, not 360 px friendly, extra dependency.

## R2. How each report gets its data to the preview

- **Decision**: Remittances and Expenses reuse their existing JSON routes and build the sheet models in the browser (dynamic import, as the download does). Standings and distribution routes gain `?view=json`, returning the sheet models.
- **Rationale**: The Workers CPU limit is why the big workbooks are browser-built (014 R4); preview adds no CPU because it skips zipping. The standings and distribution sheets are a few dozen rows, so returning models as JSON is small and keeps the existing guard (owner only) in one place.
- **Alternatives**: A separate `/preview` endpoint per report: more routes, duplicated guards. Moving standings to browser-built: larger change with no gain.

## R3. Formatting values for display

- **Decision**: A pure `formatCell(cell)` in the converter keys off `styleDefs[cell.s].numFmt`: amounts as pesos with grouping (2 decimals for the centavo formats, none for the whole-peso and `#,##0` formats, "-" for zero where the file shows "-"), the Overdue format appends " Overdue", date serials become "Mon, Nov 3" or "Nov 3" or the month name per the date format, text unchanged. Formula cells use their cached value `v`.
- **Rationale**: Mirrors what Excel shows for the same formats, so SC-001 can be tested by comparing the preview text with the displayed text of the file's cells. Money is formatted from the already-converted peso value in the model; no centavo arithmetic is added.
- **Alternatives**: Re-formatting from raw centavos in components: bypasses the model and risks a difference (for example whole-peso shares, feature 023).

## R4. Row classification and marks

- **Decision**: Classify rows from the style names of their cells: `title`, `subtitle`, `note`, `head*` (header), `grand*` / `sub*` (totals), everything else data. The "Overdue" mark is kept as the word plus the existing overdue color expressed through an app token (a danger-tone class), never a hex.
- **Rationale**: Style names are the file's own semantic labels; no extra metadata has to be added to the models. The spec asks only that marks with meaning carry over (clarification Q2), not exact styling.
- **Alternatives**: Add an explicit `kind` to every `Row`: touches every builder and the golden tests for no user value.

## R5. Large reports and the sheet picker

- **Decision**: Render only the selected sheet. Picker: a labelled `Select` at every screen size. `SegmentedToggle` is a Base UI toggle button group (no tab semantics) and cannot hold up to about 100 names. Rows of the selected sheet render in a scroll container with a sticky header row.
- **Rationale**: A yearly all-units report has about 100 sheets; a tab strip would be unusable and rendering all of them would be slow (SC-003). The summary sheet's internal links become "go to sheet" buttons.
- **Alternatives**: Virtualized list library: new dependency, not justified for a few hundred rows.

## R6. Overlay behavior

- **Decision**: The preview replaces the choices inside the same dialog (spec assumption). `DownloadCard` owns a `view: "choices" | "preview"` state; Back keeps the choices because the form fields stay mounted in the parent form component (state lives there, not in the card's children being unmounted).
- **Rationale**: Keeps one focus trap and one close path (FR-015) and keeps selections on Back (US1 scenario 6). The dialog already resets on close because `DownloadReportButton` mounts children only while open (feature 019), which gives the reset-on-reopen edge case for free.
- **Alternatives**: A second dialog on top: nested focus traps and a second close path.

## R7. Permissions and audit

- **Decision**: The preview calls the same routes with the same guards; `view=json` adds no new permission check path. Nothing is recorded for a preview (spec Assumptions).
- **Rationale**: FR-011 requires exactly the download's audience; reusing the guard guarantees it. Neither the download nor the preview writes to the database today.

## R8. Dialog width

- **Decision**: Check `components/ui/dialog.tsx` for a size option; if absent, add a `size="wide"` variant using existing tokens (no arbitrary sizes) rather than a new component.
- **Rationale**: Previews need roughly desktop table width; project rules forbid arbitrary sizes in components, so the variant uses the token scale. Resolved at implementation time; flagged as the one open implementation detail.
