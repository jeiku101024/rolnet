# Feature Specification: Free Days in Reports as a Merged "FREE" Cell

**Feature Branch**: `034-free-report-merged-cell`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "since jan 1 is free. and for every other free remittance, i want it to be a merged cell for rental deposit, and allowance and the text is free highlighted in light yellow/gray." The owner then supplied a sample of the monthly report for ROLNET-1 showing Fri, Jan 1 with the driver's name and one gray merged cell reading "FREE" across Rental, Deposit and Allowance.

## Clarifications

### Session 2027-01-01

- Q: Light yellow or light gray for the merged "Free" cell? → A: Light gray, as in the owner's sample, with the text "FREE" centered in capitals.
- Q: Should the List view in the app also merge cells for a Free row? → A: No. Only the Excel reports and the report preview change. (Default chosen; the owner's sample covers the reports only.)
- Q: Should Jan 1 be bulk-marked Free for every unit? → A: No. Jan 1, 2027 is the example day in the sample; a Free day is recorded per unit as today. (Default chosen.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A Free day reads as one merged "FREE" cell in the monthly and weekly reports (Priority: P1)

The owner downloads (or previews) a Monthly or Weekly report for a unit. On a day the unit was recorded as Free, the Date and Driver cells look as they do for any recorded day, but Rental, Deposit and Allowance are replaced by a single merged gray cell with the text "FREE" centered in it. This shows at a glance that the day was deliberately free, instead of three dashes that look like missing data.

**Why this priority**: This is the whole request. Today a Free day shows three dashes, which looks the same as an empty or unrecorded day.

**Independent Test**: Record a Free day for a unit, open its Monthly report, and confirm that day's row shows the date, the driver, and one merged gray "FREE" cell across the Rental, Deposit and Allowance columns (matching the owner's sample image).

**Acceptance Scenarios**:

1. **Given** a unit with a Free remittance on Fri, Jan 1 2027, **When** the Monthly report for January 2027 is opened, **Then** that row shows "Fri, Jan 1", the driver's name, and one merged cell spanning Rental, Deposit and Allowance with the text "FREE" centered on a light gray fill.
2. **Given** the same report, **When** looking at the unrecorded days (Sat, Jan 2 and Sun, Jan 3 in the sample), **Then** they keep their plain empty cells with no "FREE" and no fill, so a Free day can't be mistaken for an unrecorded day.
3. **Given** a Weekly report that includes a Free day, **When** it is opened, **Then** the Free day shows the same merged gray "FREE" cell.
4. **Given** a day with a Returned or Overnight / overtime remittance, **When** the report is opened, **Then** its row is unchanged: separate Rental, Deposit and Allowance amounts.

---

### User Story 2 - Totals stay correct with merged Free rows (Priority: P1)

Week subtotals, the monthly total, the net figure and the "All units" summary keep their exact values. A Free day adds ₱0.00 to Rental, Deposit and Allowance, and the subtotal rows and formulas keep working as before.

**Why this priority**: The merge must not break the numbers the owner relies on; a wrong total would be worse than the dashes it replaces.

**Independent Test**: Generate a report with a mix of Returned, Overnight and Free days; compare every subtotal, the monthly total and the All units summary against the same data with the Free day shown as a ₱0.00 day, and confirm they match.

**Acceptance Scenarios**:

1. **Given** a week with one Free day, **When** its subtotal is read, **Then** it equals the sum of the non-Free days' Rental, Deposit and Allowance.
2. **Given** the All units summary, **When** a unit has Free days, **Then** its totals are the same as before this change.
3. **Given** the workbook opened in a spreadsheet program, **When** subtotals are recalculated, **Then** they still calculate correctly with the merged cells present.

---

### User Story 3 - The in-app report preview matches the file (Priority: P2)

The report preview the owner sees before downloading shows the same merged, gray "FREE" cell, so what is previewed is what is downloaded.

**Why this priority**: The preview is meant to be a faithful look at the file; a mismatch would be confusing, but the downloaded file matters most.

**Independent Test**: Open the preview for the same unit and month as Story 1 and compare its Free row with the downloaded file.

**Acceptance Scenarios**:

1. **Given** a report with a Free day, **When** the preview is opened, **Then** the Free row shows one merged gray cell reading "FREE" across Rental, Deposit and Allowance.
2. **Given** a 360 px phone screen, **When** the preview is shown, **Then** the merged cell does not cause horizontal scrolling of the page beyond what the preview already allows.

---

### Edge Cases

- **Two records on one day** (for example a primary's day and a backup's day on the same date): each record gets its own row; only the Free one is merged.
- **Yearly report**: it shows month totals only, with no per-day rows, so it has nothing to merge and is unchanged.
- **Reversed (soft-deleted) Free record**: it is not in reports, as today; the day reverts to an unrecorded row.
- **A Free day with an expense on the same date**: the expense still appears in the expenses lines and totals as before; only the Rental, Deposit and Allowance cells merge.
- **All units summary sheet**: unchanged; it shows totals, not days.
- **Printing**: the reports still print on one A4 page with Narrow margins; the merged cell must not break that.
- **Spreadsheet programs**: the merged cell opens without a repair prompt or warning in common spreadsheet programs.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: In Monthly and Weekly unit reports, every day recorded as Free MUST show its Date and Driver as usual and ONE merged cell spanning the Rental, Deposit and Allowance columns.
- **FR-002**: The merged cell MUST read "FREE" (capital letters), centered, with a light gray fill and dark, readable text.
- **FR-003**: Days that are not Free, including unrecorded days, MUST keep their current appearance. Only Free days get the merged gray cell.
- **FR-004**: A Free day MUST contribute ₱0.00 to Rental, Deposit and Allowance; week subtotals, the monthly total, Net and the All units summary MUST equal what they are today for the same data, and their formulas MUST keep calculating correctly.
- **FR-005**: The report preview in the app MUST show the same merged gray "FREE" cell for Free days.
- **FR-006**: The Yearly report and the All units summary sheet MUST be unchanged.
- **FR-007**: Reports MUST still print on one A4 page with Narrow margins and open in common spreadsheet programs without warnings.
- **FR-008**: Existing files for data with no Free days MUST come out exactly as they do today.
- **FR-009**: The Free day MUST be recognised from the remittance's existing Free disposition (no new data to record).

### Key Entities

- **Remittance (Free)**: A day recorded with the Free disposition (rental, allowance and deposit ₱0.00, no payment). It already exists; this feature changes only how reports show it.
- **Report day row**: One line in a unit's Monthly or Weekly report: date, driver, and either three amounts or, for a Free day, one merged "FREE" cell.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a report with a Free day, 100% of Free days show the merged gray "FREE" cell, and 0 non-Free days or unrecorded days do.
- **SC-002**: Every subtotal, monthly total, Net figure and All units summary value is identical to the value for the same data before this change (0 differences across a test month with Returned, Overnight and Free days).
- **SC-003**: The owner can tell a Free day from an unrecorded day at a glance without reading any figures: in the sample month, the Free day is the only gray row and the unrecorded days are plain.
- **SC-004**: The preview and the downloaded file show the same Free days, with no mismatch in a month-long test report.
- **SC-005**: Reports with no Free days are byte-for-byte the same as before the change, and every report still prints on one A4 page and opens without a repair prompt.

## Assumptions

- "Free day" here means a remittance recorded with the Free disposition from feature 031; this feature does not add a way to record one.
- The fill is the light gray in the owner's sample; an exact shade is chosen during planning so the text stays readable and prints well in black and white.
- The change applies to the Monthly and Weekly unit sheets and the in-app report preview only. The List view, Daily view cards and dashboard keep what feature 031 built (the green Free tag).
- Jan 1, 2027 in the sample is just the example date; no bulk "mark every unit Free" action is part of this feature.
- A day with two records shows two rows, as today.
- The Free day is identified by its zero rental, which the database allows only for Free records, so no new stored data is needed.
