# Feature Specification: Unit Name on Expenses and Overall Monthly Expenses Download

**Feature Branch**: `032-expense-unit-name-overall`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Change the dropdown and on the list of expense to include the name of the unit, not only the body number and the plate number. also, in the download expenses sheet, include an option to have an overall expenses monthly for all units accumulated."

## Clarifications

### Session 2027-01-01

- Q: What should "the name of the unit" be? → A: The existing required "Unit name" shown on the Units page (e.g. ROLNET-1); no new field.
- Q: What should the overall sheet show besides per-unit totals and the grand total? → A: A fleet-wide breakdown by expense category.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Recognize a unit by its name when recording an expense (Priority: P1)

When the owner adds or edits an expense, the Unit choice shows each unit as its body number, plate number and its name (for example "ROLNET-1 · Body 0607 · TRB 4137"). The owner can tell units apart without remembering which body number is which vehicle.

**Why this priority**: Picking the wrong unit puts a cost on the wrong unit's books. This is the point where the mistake happens, so it gives the most value.

**Independent Test**: Open Add expense and look at the Unit choice. Every active unit shows body number, plate number and name. Save an expense against one and confirm it is recorded on that unit.

**Acceptance Scenarios**:

1. **Given** units exist, **When** the owner opens Add expense, **Then** each Unit option shows body number, plate number and unit name.
2. **Given** an expense on a unit that has since been archived, **When** the owner edits it, **Then** that unit still appears, marked archived, with its name.
3. **Given** a long unit name, **When** the Unit choice is shown at a 360 px wide screen, **Then** the option stays readable and nothing overflows the screen.

---

### User Story 2 - See the unit name in the expenses list (Priority: P1)

In the Expenses list, the Unit column shows the unit's name together with its body number, so each row tells the owner which vehicle the cost belongs to. The name is also found by the list's search.

**Why this priority**: The list is where the owner reviews costs. Body numbers alone are easy to misread.

**Independent Test**: Open Expenses with several records. Each row shows body number and unit name. Search by part of a unit name and only matching rows remain.

**Acceptance Scenarios**:

1. **Given** expenses on several units, **When** the owner opens the list, **Then** each row shows the unit's body number and name.
2. **Given** the list, **When** the owner searches for a unit name, **Then** the rows for that unit are listed.
3. **Given** the unit cell links to the unit's page, **When** the owner taps it, **Then** it still opens that unit.

---

### User Story 3 - Download an overall monthly expenses sheet for all units (Priority: P2)

On the Expenses download, the owner picks a month and year and can choose an overall sheet that adds up the expenses of all units for that month. Today the download gives one sheet per unit. The overall option gives the fleet-wide total and how it breaks down by unit, so the owner sees the month's total fleet upkeep cost in one place.

**Why this priority**: It saves the owner from adding up per-unit sheets by hand. It builds on the existing download, so it comes after the recognition fixes.

**Independent Test**: Download the month's expenses with the overall option. The file has an overall sheet whose grand total equals the sum of all unit totals for that month.

**Acceptance Scenarios**:

1. **Given** the Expenses download, **When** the owner views the options, **Then** they can choose to include an overall all-units monthly sheet.
2. **Given** a month with expenses on several units, **When** the owner downloads with the overall option, **Then** the file has an overall sheet listing each unit's total, a category breakdown, and a grand total equal to the sum of the unit totals and to the sum of the category totals.
3. **Given** a month with no expenses, **When** the owner downloads with the overall option, **Then** the overall sheet shows zero totals and a "No expenses" note, and the download still succeeds.
4. **Given** the overall option is not chosen, **When** the owner downloads, **Then** the file is the same per-unit workbook as before.

---

### Edge Cases

- Two units share the same name: they stay distinguishable by body number and plate number.
- An active unit with no expenses in the month: it still appears on the overall sheet with a zero total. An archived unit with none is left out.
- Expenses on archived units in the chosen month are counted in the overall total.
- Unit names or notes starting with "=" or similar are shown as plain text in the download, never evaluated.
- The overall total matches the sum of per-unit sheets to the centavo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Unit choice in Add expense and Edit expense MUST show each unit's body number, plate number and name.
- **FR-002**: An archived unit attached to an expense being edited MUST remain selectable and be shown with its name and an archived marker.
- **FR-003**: The Expenses list MUST show each row's unit name together with its body number.
- **FR-004**: The Expenses list search MUST match on unit name as well as the existing fields.
- **FR-005**: The unit cell in the list MUST keep linking to the unit's page.
- **FR-006**: The name shown MUST be the unit's existing "Unit name" as set on the Units page, and it MUST update on these screens when renamed there.
- **FR-007**: The Expenses download MUST offer an option to include an overall monthly sheet covering all units together.
- **FR-008**: The overall sheet MUST list each unit with its expense total for the chosen month, a grand total of all units, and a fleet-wide breakdown of the month's expenses by category.
- **FR-009**: The overall sheet MUST include every active unit, even with no expenses that month (zero total), and every archived unit that has expenses that month. An archived unit with no expenses that month is left out, as it is from the per-unit sheets.
- **FR-010**: The overall grand total MUST equal both the sum of the per-unit totals and the sum of the category totals, in exact centavos.
- **FR-011**: Choosing the overall option MUST NOT remove the per-unit sheets; the default download without the option MUST remain unchanged.
- **FR-012**: All new and changed screens MUST remain usable at a 360 px wide viewport.

### Key Entities

- **Unit**: A tricycle with body number, plate number and a required unit name (e.g. ROLNET-1) shown to people. Identity on expense screens is the three together.
- **Expense**: A dated cost recorded against one unit.
- **Overall monthly expenses**: A one-month roll-up across all units: per-unit totals, totals by expense category, and a grand total.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of units in the expense Unit choice and the expenses list show their unit name.
- **SC-002**: An owner can pick the correct unit for a new expense from the list without looking elsewhere, in a single pass.
- **SC-003**: An owner can get the fleet's total expenses for a month in one download and under 1 minute, without manual adding.
- **SC-004**: The overall grand total matches the sum of all per-unit sheet totals and the sum of the category totals for the month with zero difference.
- **SC-005**: Every changed screen is usable at 360 px wide with no horizontal scrolling.

## Assumptions

- The "name of the unit" is the existing required "Unit name" (e.g. ROLNET-1) already entered on the Units page; no new field or data entry is needed.
- The overall sheet is an extra option in the existing monthly Expenses download, using the same month and year choice.
- The overall option is off by default so the current download is unchanged, and it is added as an extra sheet alongside the per-unit sheets.
- Only the owner uses these screens, as today; no new permissions.
- Other screens that show units (remittances, dashboard) are out of scope.
