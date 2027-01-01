# Feature Specification: Free Disposition

**Feature Branch**: `031-free-disposition`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Add a new disposition. 'Free'. It means the driver has a free day with nothing to remit. so when this is chosen, the payment received input is highlighted and shown to be blocked. Rental value will also be changed to 'Free' with green text or something like it indicates/tagged to be free. like a text with background same as the second photo with primary 'primary' but in shades of green that it compliments each other."

## Clarifications

### Session 2027-01-01

- Q: Who should be allowed to choose "Free" on a remittance: the owner only, or staff as well? → A: Owner and staff both, same permissions as the other dispositions (no extra approval or review flag).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Record a free day on the Daily view (Priority: P1)

On a day when a driver is excused from remitting (a free day), the person recording remittances opens the unit's card on the Daily view and picks **Free** in the Disposition dropdown, next to Returned and Overnight / overtime. The card immediately shows that nothing is owed: the Rental figure turns into a green "Free" tag, and the Payment received field is visibly blocked. They press Save remittance and the day is recorded as Free with no money due and none received.

**Why this priority**: This is the whole feature. Without it, a free day has to be faked (for example as a returned unit with a ₱180 rental and a ₱180 shortfall), which corrupts the driver's balance, the unit's totals and the reports.

**Independent Test**: On a unit with an assigned driver, choose Free, confirm the Rental shows a green "Free" tag and Payment received is blocked, save, and confirm the saved card shows Free, a settled balance and no money owed.

**Acceptance Scenarios**:

1. **Given** an unrecorded card with Disposition "Returned", **When** the user selects "Free", **Then** the Rental amount is replaced by a green "Free" tag and the Payment received field becomes blocked (greyed, highlighted as unavailable, and not editable).
2. **Given** the user selected "Free" and had typed a payment amount earlier, **When** the selection changes to Free, **Then** the typed amount is cleared and the field stays blocked.
3. **Given** Disposition is "Free", **When** the user presses Save remittance, **Then** the record is saved with disposition Free, rental due ₱0.00, payment received ₱0.00, and no payment can be submitted with it.
4. **Given** Disposition is "Free", **When** the user switches back to "Returned" or "Overnight / overtime" before saving, **Then** the Rental shows the normal amount again (₱180.00 or ₱300.00), Payment received is editable again, and the Free tag disappears.
5. **Given** a saved Free record, **When** it is viewed on the Daily view, **Then** it shows the green "Free" tag in place of the rental, Payment received stays blocked (locked like other saved cards), and its balance reads as settled rather than owing.

---

### User Story 2 - Free days read correctly everywhere else (Priority: P2)

A Free record appears in the Remittances List view, the record details page, the dashboard, driver balances and the Excel reports. On screens that show a disposition it is labelled "Free"; everywhere it counts as a recorded day for the unit, contributes ₱0.00 to rental due and ₱0.00 to payments received, and never shows as an unpaid shortfall. The Excel workbooks don't show dispositions, so a Free day appears there as a ₱0.00 rental day.

**Why this priority**: The Daily view is useless if downstream totals still treat the day as owing ₱180. It depends on Story 1 having created Free records.

**Independent Test**: Save a Free record, then open the List view, the record details page, the dashboard and a weekly/monthly report for that date; each shows "Free" (screens) or ₱0.00 (reports) with no balance owed, and the day counts as recorded.

**Acceptance Scenarios**:

1. **Given** a saved Free record, **When** the user opens the List view, **Then** its disposition reads "Free" and its due, received and balance are all ₱0.00 / settled.
2. **Given** a saved Free record, **When** the owner opens the record's details page, **Then** the description reads "Free" (not "Returned to garage") and no payment can be added.
3. **Given** a Free day in a week or month, **When** a report is generated or previewed, **Then** that day contributes ₱0.00 to rental, received and deposit, and is not counted as an outstanding balance.
4. **Given** the "N of M recorded" count on the Daily view, **When** a unit's day is saved as Free, **Then** it counts as recorded.

---

### User Story 3 - Correct a wrongly recorded Free day (Priority: P3)

The owner can reverse a Free record on its details page, the same way other dispositions are reversed, so the day can be re-recorded with the right disposition.

**Why this priority**: Dispositions never change after saving, so a mistaken Free must be undoable through the existing reversal path; this only needs to keep working.

**Independent Test**: Reverse a saved Free record from its details page and confirm the unit's card returns to unrecorded for that date.

**Acceptance Scenarios**:

1. **Given** a saved Free record, **When** the owner reverses it on the details page, **Then** the record is soft-removed, the card is unrecorded again, and a new disposition can be recorded.

---

### Edge Cases

- A Free record must not accept any payment through any path (Daily card, details page, direct request); a non-zero payment against a Free record is refused with a clear message.
- The unit has no assigned driver for the date: Free can't be saved, same as every other disposition ("Assign driver" stays the only action).
- A unit In repair or Retired on the date stays a grayed-out blocked card; Free does not override that.
- Editing a saved Free record (Edit remittance) only allows changing Notes; the disposition and the blocked payment don't change.
- Past dates: recording Free on a past date follows the same confirmation as other past-date edits.
- Existing records (Returned, Overnight / overtime) are unchanged and keep their amounts and labels.
- At a 360 px viewport the green "Free" tag and the blocked field must not overflow or wrap awkwardly next to the Rental row.
- Allowance and deposit on a Free day: both show ₱0.00, since there is nothing remitted to split (see Assumptions).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Disposition dropdown on a Daily view card MUST offer a third option, "Free", alongside "Returned" and "Overnight / overtime".
- **FR-002**: When "Free" is selected, the Rental value MUST be replaced by a "Free" tag styled like the existing "Primary" driver tag (soft tinted background, bold small text, rounded), but in green shades that pair with the app's existing palette, with text contrast that stays readable.
- **FR-003**: When "Free" is selected, the Payment received field MUST be visibly highlighted as blocked (distinct blocked styling, not editable or focusable, and clear to a screen-reader user that it is unavailable), and any amount typed earlier MUST be cleared.
- **FR-004**: Selecting another disposition after Free MUST restore the normal rental amount, re-enable Payment received, and remove the Free tag, all before saving.
- **FR-005**: A Free record MUST be saved with a rental due of ₱0.00 and received of ₱0.00, and MUST be rejected by the system if any payment is attached to it.
- **FR-006**: Allowance and deposit on a Free record MUST be ₱0.00.
- **FR-007**: A saved Free record MUST never appear as owing, shortfall, or unpaid; its balance indicator reads as settled.
- **FR-008**: "Free" MUST be the label used for the disposition in the Daily view, List view, record details page, search/filter options and dashboard. Driver balances and the Excel reports (including the report preview) don't show dispositions; they MUST show a Free day as ₱0.00 rental, allowance and deposit and never as owing.
- **FR-009**: A Free record MUST count as a recorded day for its unit and date, and toward the "N of M recorded" indicator, with ₱0.00 in received totals.
- **FR-010**: Saved dispositions remain unchangeable from the Daily view; the owner MUST still be able to reverse a Free record from its details page.
- **FR-011**: Existing records and the ₱180.00 / ₱300.00 rentals for Returned and Overnight / overtime MUST be unchanged.
- **FR-012**: The new green tag and blocked field MUST use the app's design tokens and work at a 360 px viewport, in light and dark themes.
- **FR-013**: The same rules MUST hold in demo mode (Free selectable, tagged and blocked, saved without a payment).
- **FR-014**: Owner and staff MUST both be able to choose Free, with no extra approval step or review flag; the owner can reverse any Free record.

### Key Entities

- **Remittance**: The daily record for a unit, driver and date. Gains a third disposition value, Free, which carries a rental due of ₱0.00 and no payments.
- **Disposition**: The outcome of the day for a unit: Returned, Overnight / overtime, or Free. Decides the rental due.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can record a free day for a unit in under 10 seconds (open card, choose Free, save), with no amount to type.
- **SC-002**: 100% of Free records show ₱0.00 due, ₱0.00 received and a settled balance in the Daily view, List view, dashboard, driver balances and reports; none appears as an unpaid shortfall.
- **SC-003**: On choosing Free, the green "Free" tag and the blocked Payment received field appear within one screen update (no save needed), and the field is visibly disabled, cannot be focused or typed into, and explains why in text.
- **SC-004**: No existing Returned or Overnight / overtime record changes in amount, label or balance after the feature ships.
- **SC-005**: The Daily card stays fully usable, with no horizontal scrolling or clipped text, at a 360 px wide viewport.

## Assumptions

- A "free day" means the driver owes no rental that day; it is not a reduced rental or a discount, and the payment can never be non-zero.
- Allowance and deposit are ₱0.00 on a Free day, because nothing is remitted (confirmed by the owner on 2027-01-01).
- The "Free" tag copies the look of the existing "Primary" tag (pale tinted chip with darker text of the same hue) using green tokens chosen to sit well beside the yellow/navy brand palette; exact shades are decided during planning against `DESIGN.md`.
- Free is available to everyone who can record remittances today (owner and staff), with the same permissions as other dispositions (confirmed in clarification).
- Free follows every existing rule for a remittance: requires an assigned driver, one record per unit per date, soft delete only, and the same past-date confirmation.
- Free days are not counted as an issue in driver balances; they are simply days with nothing due.
- Out of scope: reduced or partial rentals, a configurable "free" reason, and bulk-marking several units Free at once.
