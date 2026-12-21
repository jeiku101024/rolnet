# Feature Specification: Report Preview Before Download

**Feature Branch**: `029-report-preview`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Client/owner wants to have 'Preview' before downloading the excel sheet in the existing download reports for pages."

## Clarifications

### Session 2026-12-21

- Q: Should the year-end distribution download also get a Preview, or only the three overlay downloads? → A: Include it; all four downloads get a Preview (Story 4 and FR-002 stay).
- Q: Should the preview be a simple table per sheet or a close copy of the Excel sheet's styling? → A: Simple table per sheet in the app's own styling; meaning-bearing marks such as "Overdue" and its color carry over.
- Q: Should "Download .xlsx" from the preview rebuild the file from the latest data or save exactly what the preview showed? → A: Rebuild from the latest data; the preview's "prepared at" time shows when it was made, so a small difference is expected if data changed meanwhile.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Preview a remittance report before downloading it (Priority: P1)

An owner opens the download overlay on Remittances, picks Weekly, Monthly or Yearly, a period and a scope, and wants to check the report before saving it. Next to "Download .xlsx" there is a "Preview" button. Pressing it replaces the choices with an on-screen view of the workbook as it would be downloaded: a title band with the period, a picker with one choice per sheet (the summary and each unit), and the rows and totals of the selected sheet. If it looks right, the owner presses "Download .xlsx" from the preview and receives exactly what they saw. If not, they press "Back", change the period or scope, and preview again.

**Why this priority**: Remittance reports are the most used and the most varied (three period types, all units or one unit), so choosing the wrong period or scope is the likeliest mistake. It also defines the preview pattern the other stories reuse.

**Independent Test**: On Remittances, open the overlay, preview a Weekly, a Monthly and a Yearly report for All units and for one unit, step through every sheet, then download from the preview and compare every figure with the file.

**Acceptance Scenarios**:

1. **Given** the Remittances download overlay is open, **When** it is shown, **Then** it offers both "Preview" and "Download .xlsx", and "Download .xlsx" still works directly without previewing.
2. **Given** chosen options, **When** the user presses Preview, **Then** a loading state shows, then the preview appears with the report's title band (period and scope) and the first sheet.
3. **Given** a report with several sheets, **When** the user picks another sheet, **Then** that sheet's content shows, and the sheet names are the same as the file's sheet tabs and in the same order.
4. **Given** the preview, **When** read, **Then** its columns, rows, row order, totals, and "no data" lines match the file for the same choices, with money shown in pesos with centavos.
5. **Given** the preview, **When** the user presses "Download .xlsx", **Then** the file downloads with the same name and content as the preview shows, without the user re-entering choices.
6. **Given** the preview, **When** the user presses "Back", **Then** the overlay returns to the choices with the previous selections kept.
7. **Given** a period with no remittances, **When** previewed, **Then** the preview says so in plain words instead of showing an empty or broken view.
8. **Given** a user without report-export permission, **When** a preview is requested by any route, **Then** it is refused, the same as the download.

---

### User Story 2 - Preview the monthly Sinking fund standings (Priority: P2)

The owner opens the standings overlay on Sinking fund, picks a month, and presses "Preview" to see the ranked participant table (Rank, Participant, Total savings, Total loans, Unpaid balance, overdue marking and the totals row) before saving the file.

**Why this priority**: Owner-only and monthly, so there are fewer ways to choose wrongly than on Remittances, but the figures are sensitive and worth checking on screen first.

**Independent Test**: Preview a past month and the current month, check the "as of" date, ranking, overdue marking and totals, then download from the preview and compare with the file.

**Acceptance Scenarios**:

1. **Given** the standings overlay, **When** it is shown, **Then** "Preview" and "Download .xlsx" are both offered.
2. **Given** a chosen month, **When** the owner presses Preview, **Then** the table shows the same participants, ranks, amounts, "Overdue" marking and totals row as the file would, with the title band showing the month and, for the current month, the "as of" date.
3. **Given** the preview, **When** the owner presses "Download .xlsx" or "Back", **Then** the behavior is the same as in Story 1.
4. **Given** a user who is not the owner, **When** they request the preview by any route, **Then** it is refused, the same as the file.

---

### User Story 3 - Preview the monthly Expenses workbook (Priority: P2)

A user on Expenses opens the overlay, picks a month and presses "Preview" to see each unit's expenses for the month, one sheet per unit, before saving the file.

**Why this priority**: Same value as Story 2; any user who can open Expenses benefits from checking the month before saving.

**Independent Test**: Preview a month where some units have expenses, some none, and an archived unit has expenses; check sheet order, rows, totals and the "No expenses" line, then download from the preview and compare.

**Acceptance Scenarios**:

1. **Given** the Expenses overlay, **When** it is shown, **Then** "Preview" and "Download .xlsx" are both offered.
2. **Given** a chosen month, **When** the user presses Preview, **Then** the sheet picker lists the same units in the same natural order as the file's tabs, and each sheet shows its title band, rows, oldest first, and total.
3. **Given** a unit with no expenses that month, **When** its sheet is previewed, **Then** it shows "No expenses for [month year]" and a total of 0.
4. **Given** the preview, **When** the user presses "Download .xlsx" or "Back", **Then** the behavior is the same as in Story 1.

---

### User Story 4 - Preview the year-end distribution report (Priority: P3)

On Sinking fund, the year-end interest distribution download (the existing "Download year-end distribution (Excel)" in the distribution details) gets the same Preview step, so the owner can read the table before saving it.

**Why this priority**: A page download too, but a one-click download of a table already visible in the same dialog, so the benefit is smaller.

**Independent Test**: Open a distribution's details, preview it, and compare the preview with the table in the dialog and with the downloaded file.

**Acceptance Scenarios**:

1. **Given** a distribution's details, **When** the owner chooses to preview the Excel report, **Then** a preview of the year-end distribution workbook shows with the same rows and totals as the file.
2. **Given** the preview, **When** the owner presses "Download .xlsx", **Then** the same file the existing download produces is saved.

---

### User Story 5 - A preview that is consistent and easy to use on a phone (Priority: P2)

On every page, the preview looks and behaves the same way, is readable at 360 px without sideways scrolling of the whole page, and handles slow or failed loads gracefully.

**Why this priority**: The fleet is run mostly from phones; a preview that needs a desktop would not be used.

**Independent Test**: At 360 px and at desktop width, preview each report by keyboard and by touch, with a slow and a failing request, and a very wide table.

**Acceptance Scenarios**:

1. **Given** a preview with more columns than fit the screen, **When** viewed at 360 px, **Then** only the table area scrolls sideways; the overlay and page do not, and the header row and sheet picker stay usable.
2. **Given** a preview, **When** the user presses Escape or the close button, or clicks outside, **Then** the overlay closes and focus returns to the button that opened it.
3. **Given** the preview is loading, **When** the user waits, **Then** the buttons show a loading state and cannot trigger a second request.
4. **Given** the preview fails to load, **When** the failure is reported, **Then** a plain-language error and a retry option show, the user stays on the choices, and their selections are kept.
5. **Given** dark mode, **When** a preview is shown, **Then** it is fully legible using the app's existing colors.

---

### Edge Cases

- The user previews, goes Back, changes the period, and previews again: the new preview replaces the old and no stale figures remain.
- Data changes between the preview and the download (for example a remittance is added): the download reflects the data at download time; the preview is labelled with the time it was prepared so the difference can be understood.
- A yearly all-units report has many sheets and rows: the preview stays responsive, and long sheets scroll within the preview rather than stretching the overlay.
- A very long participant name, unit name, category or note: it wraps or is cut within its column without breaking the layout.
- Access is revoked after the overlay opened: the preview and the download are both refused with a clear message, not shown empty.
- Overlay closed and opened again: it resets to the choices with defaults, with no earlier preview or error.
- Cell colors and marks that carry meaning in the file (for example "Overdue") are carried into the preview so the meaning is not lost.
- Print setup (paper, margins, one page wide) cannot be judged in a screen preview; the preview states that it shows contents, not the printed layout.

## Requirements *(mandatory)*

### Functional Requirements

**Preview step (all downloads)**

- **FR-001**: Every existing page download overlay (Remittances report, Sinking fund monthly standings, Expenses monthly workbook) MUST offer a "Preview" button beside "Download .xlsx".
- **FR-002**: The year-end distribution download on Sinking fund MUST also offer a preview before saving.
- **FR-003**: "Download .xlsx" MUST keep working without previewing first; the preview is optional.
- **FR-004**: Pressing Preview MUST show the report's contents on screen in the same overlay, with a loading state while it is prepared and no second request possible while loading.
- **FR-005**: The preview MUST show the report title band, one selectable choice per sheet (a labelled sheet picker) in the same names and order as the file's sheets, and the selected sheet's header row, data rows and totals.
- **FR-006**: The preview MUST show the same figures, rows, row order, totals, empty-data lines and marks (such as "Overdue" and its color) as the file would for the same choices; money MUST be shown in pesos in the same format the file uses for that cell (for example, whole pesos where the file shows whole pesos, and "-" where the file shows "-").
- **FR-007**: The preview MUST NOT save, store or hand a file to the browser, and MUST NOT count as a download.
- **FR-008**: From the preview the user MUST be able to press "Download .xlsx" to receive the file for the same choices, with the same file name as a direct download, and "Back" to return to the choices with selections kept. The year-end distribution preview has no choices, so it offers "Close" instead of "Back".
- **FR-009**: The preview MUST show the time it was prepared and a note that it shows contents, not the printed layout. The time uses the fleet's local time, as the rest of the app does.
- **FR-010**: A report with no data MUST show a plain-language message in the preview and still allow Back.

**Access and consistency**

- **FR-011**: Preview MUST be available to exactly the users who can download that report, and MUST be refused by any route to anyone else.
- **FR-012**: The preview and the file MUST be produced from the same report definition so they cannot disagree; a change to a report's columns or rules MUST show up in both.
- **FR-013**: The preview MUST accept exactly the choices the download accepts, with the same validation and messages.

**Presentation and accessibility**

- **FR-014**: The preview MUST work at a 360 px viewport and in dark mode, using existing design tokens; only the table area may scroll sideways, and long sheets scroll within the preview.
- **FR-015**: The overlay MUST keep its existing behavior: closes on Escape, close button and outside click, traps focus, and returns focus to the opening button.
- **FR-016**: If preparing the preview fails, the user MUST see a plain-language error with a retry option, remain on the choices, and keep their selections.
- **FR-017**: The sheet picker and table MUST be operable by keyboard and expose their structure (a labelled picker, table header cells) to assistive technology.

### Key Entities *(include if feature involves data)*

- **Report preview**: An on-screen rendering of one report for one set of choices (period, scope or month), made of the title band, the preparation time, and one or more sheets. It is read-only and not stored.
- **Preview sheet**: One sheet choice of the preview, with a name, a title band, a header row, data rows, optional marks, and optional totals; it corresponds one-to-one with a sheet of the downloadable file.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every tested report (weekly, monthly, yearly, all units and one unit; standings; expenses; year-end distribution), 100% of figures, rows, sheet names and totals in the preview match the downloaded file for the same choices, with zero differences.
- **SC-002**: A user can go from the choices to a visible preview in at most 2 interactions and from the preview to the saved file in 1 more.
- **SC-003**: A typical report's preview appears in under 5 seconds for the fleet's expected size.
- **SC-004**: Users who lack permission to download a report cannot obtain its preview by any route in 100% of attempts.
- **SC-005**: Every preview can be opened, read, switched between sheets, and closed using only the keyboard, and is usable at 360 px without the page scrolling sideways.
- **SC-006**: In a failure test, 100% of failed previews show an error with retry and keep the user's selections.
- **SC-007**: The owner can confirm a report's period and scope are right before saving without opening the downloaded file in a spreadsheet app, in a walkthrough with the client.

## Assumptions

- "Existing download reports for pages" means the downloads from feature 019 (Remittances, monthly standings, monthly Expenses) plus the year-end distribution download from the Sinking fund; no other downloads exist today.
- Preview is a read-only on-screen view of the workbook's contents (tabs, rows, totals, key marks) as a plain table in the app's own styling; it does not copy the file's fonts, fills, borders or column widths, is not a rendering of the printed page or a spreadsheet editor, and users cannot edit, sort or filter in it.
- The preview opens inside the existing download overlay (replacing the choices) rather than a new page, to keep the current flow and focus handling.
- Preview follows the same permissions as the matching download; nothing new is recorded for a preview, and no file is created.
- The download from the preview re-prepares the file at that moment, so very recent changes can appear in the file but not the preview; the "prepared at" time makes this visible.
- Existing workbook content, names, print setup and download behavior are unchanged.
- Users have a connection that can fetch the report; there is no offline preview.
