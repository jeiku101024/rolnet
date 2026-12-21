# Contract: Preview in the download overlay

Extends the shared overlay contract of feature 019 (`specs/019-page-report-downloads/contracts/download-overlay.md`). Everything there still holds; this adds the Preview step.

## Card actions

- The choices view shows two buttons: **Preview** (secondary) and **Download .xlsx** (primary). Download keeps working without previewing (FR-003).
- Both buttons are disabled while either is pending. Pending labels: "Preparing preview…" and "Creating report…".
- Validation before Preview is the same as before Download (FR-013): the same messages for an incomplete period or a missing unit.

## Preview view (replaces the choices inside the same dialog)

Top to bottom:

1. Heading line: report title (period and scope, or month), and "Prepared at HH:MM" (FR-009).
2. Sheet picker when there is more than one sheet: a labelled select on every screen size (the existing segmented toggle is a button group, not tabs, and cannot hold up to about 100 names). Options use the file's sheet names, same order (FR-005).
3. The selected sheet as a table with the sheet's own title band, a sticky header row, data rows, and a totals row. Only this area scrolls sideways; long sheets scroll vertically inside it (FR-014).
4. An empty report shows the title band and the plain line the file has ("No expenses for …"); if the report has no rows at all, the message "Nothing to report for these choices." (FR-010).
5. Footnote: "This shows the report's contents, not how it will print."
6. Footer: **Back** (outline) and **Download .xlsx** (primary).

## Behavior

| Event | Result |
|---|---|
| Press Preview | Fetch and build; on success switch to the preview view; first sheet selected |
| Preview fails | Stay on the choices; show the plain-language error and Retry; selections kept (FR-016) |
| Back | Return to the choices with all selections as they were |
| Download .xlsx (in preview) | Runs the card's normal download for the same choices (rebuilds from the latest data); status line shows "Report downloaded: <file name>." and the preview stays open |
| Escape, Close, outside click | Dialog closes; focus returns to the opening button; next open starts at the defaults |
| Change of choices, then Preview again | Previous preview discarded; no stale figures |

## Accessibility

- Sheet picker is a labelled select ("Sheet").
- The table is a real `table` with `th scope="col"` header cells and a caption (the sheet's title); merged title bands use `colSpan`.
- "Overdue" cells show the word as well as the color, so meaning does not depend on color alone.
- Focus moves to the preview heading when the view changes and to the first field when returning to the choices; the dialog's focus trap is unchanged.

## Distribution dialog (Story 4)

In `distribution-details-dialog.tsx`, a **Preview** button sits beside "Download year-end distribution (Excel)". It opens the same preview view (inside a second dialog holding `ReportPreview`, because that dialog has no choices) with Back replaced by Close (FR-008 exception: there are no choices to return to). The download link is unchanged.
