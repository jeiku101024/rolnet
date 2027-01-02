# Feature Specification: Unit "In Service From" Date (Back-Dated Units in Daily Views)

**Feature Branch**: `038-backdated-unit-visibility`

**Created**: 2027-01-02

**Status**: Draft

**Input**: User description: "A bug is found, or is this intentional? We cannot see units in the Remittances Daily view even though I already added units. I investigated the audit history: the units were added on January 2, and any date before January 2 does not show them."

## Findings (why this happens)

This is **intentional, by an earlier rule** (feature 010, FR-011a): a unit appears in the Remittances Daily view and the Daily assignment view only on or after the day it was *added to the app*. Earlier dates leave it out of the cards, counts and totals, and reject assignments for those dates.

The rule does not fit how the fleet is really used. The units were already running before the owner typed them into the app on January 2, and the owner now needs to record remittances for the days before that (for example Friday, January 1, 2027). Because the app treats "the day I typed it in" as "the day the unit started", those dates show "No units scheduled for this date." and the owner cannot back-fill history. So the rule is working as designed, but the design is the defect: the app has no way to say when a unit really started operating.

## Clarifications

### Session 2027-01-02

- Q: Should each unit get its own editable "In service from" date, or should every unit appear on all past dates? → A: Each unit has an editable "In service from" date (default today); units show only from that date.
- Q: For units already added on January 2, should the app set "In service from" automatically or should the owner edit each? → A: Offer a one-time owner action "set all existing units to start on [date]"; per-unit editing still works.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Record remittances for days before a unit was added to the app (Priority: P1)

The owner added units on January 2 but the units were already operating. The owner sets each unit's "In service from" date to the real start date (or earlier, such as January 1), then opens the Remittances Daily view on a past date and sees those units, assigns drivers, and records remittances.

**Why this priority**: It blocks the owner's current work: past days cannot be recorded at all.

**Independent Test**: Add a unit with "In service from" set to a date before today. Open Remittances Daily view and Daily assignment on that date and on the day before it. The unit shows from its "In service from" date, not before it, and a remittance can be recorded on that date.

**Acceptance Scenarios**:

1. **Given** a unit whose "In service from" is Friday, January 1 (set when adding it or by editing it), **When** the owner opens the Remittances Daily view on January 1, **Then** the unit has a card (with its assigned driver or the "Assign driver" prompt) and counts toward "N of M recorded".
2. **Given** the same unit, **When** the owner opens a date before January 1, **Then** the unit is left out of cards, counts and totals.
3. **Given** a unit with "In service from" on January 1, **When** the owner assigns a driver and records a remittance for January 1, **Then** both succeed and the remittance appears in lists, reports and the dashboard for that date.
4. **Given** the Daily assignment view, **When** the owner opens January 1, **Then** the unit appears and can be assigned for that date.

---

### User Story 2 - Fix units that were already added with the wrong start date (Priority: P1)

Units already in the app (added January 2) must be correctable without deleting and re-adding them. The owner edits the unit and moves its "In service from" date earlier (or later).

**Why this priority**: The owner's existing units are affected now; without this they would have to re-create them and lose history.

**Independent Test**: Edit an existing unit, set "In service from" to an earlier date, save; the unit then shows on the daily views from that date. The change is in the audit history.

**Acceptance Scenarios**:

1. **Given** a unit whose "In service from" is January 2, **When** the owner changes it to January 1 and saves, **Then** the unit shows on January 1 in both daily views.
2. **Given** a unit that has saved remittances or assignments before a new, later "In service from" date, **When** the owner tries to set it later than its earliest record, **Then** the app refuses and says which date the earliest record is on.
3. **Given** any change to "In service from", **When** it is saved, **Then** the audit history records who changed it, the old date and the new date.

---

### User Story 3 - Sensible default for new units (Priority: P2)

When adding a unit, "In service from" is pre-filled with today so the common case (a brand-new unit) needs no extra thought, and the owner can pick an earlier date.

**Why this priority**: Keeps adding a unit quick; the override is what matters for back-filling.

**Independent Test**: Open Add unit; "In service from" shows today; save without touching it and the unit appears from today.

**Acceptance Scenarios**:

1. **Given** the Add unit form, **When** it opens, **Then** "In service from" shows today's date in the fleet time zone.
2. **Given** the date field, **When** the owner picks a date after today, **Then** it is refused (a unit cannot start in the future).

---

### Edge Cases

- The bulk "Set all units to start on [date]" action skips any unit whose earliest saved record is before that date, and lists those units instead of failing the whole action.
- A unit already has a saved remittance on a date earlier than its "In service from" (recorded under the old rule): that saved card keeps showing on its date, as before.
- Existing units (added before this feature): "In service from" starts as the day each was added, so nothing changes until the owner edits it.
- Status history (In repair, Retired) still applies from its own effective dates; a unit retired before the date is still blocked on that date.
- Archived units never appear on any date.
- A unit with "In service from" on a date where the selected date equals it appears on that very day (inclusive).
- Dates are interpreted in the fleet time zone, not the device's.
- Only the owner can change "In service from", the same as every other unit edit; staff accounts cannot.
- The date picker in Remittances still blocks dates after today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every unit MUST have an "In service from" date that says the first day it operates in the fleet.
- **FR-002**: The Remittances Daily view and the Daily assignment view MUST show a unit on a date only if that date is on or after its "In service from" date (replacing "the day it was added to the app"), except that a unit with a remittance saved for the date MUST still show that saved card.
- **FR-003**: On dates before a unit's "In service from", the unit MUST be left out of cards, counts and totals, and assignments for those dates MUST be rejected.
- **FR-004**: The Add unit form MUST include an "In service from" date, pre-filled with today (fleet time zone), that the owner can set to any earlier date.
- **FR-005**: The Edit unit form MUST let the owner change "In service from" for existing units, earlier or later.
- **FR-006**: The app MUST refuse an "In service from" date later than today, and MUST refuse a date later than the unit's earliest saved assignment or remittance (ignoring deleted records), naming that date.
- **FR-007**: Existing units MUST keep their current behaviour until edited: their "In service from" starts as the date each was added (fleet time zone).
- **FR-007a**: The owner MUST be able to run a one-time bulk action on the Units register, "Set all units to start on [date]", that applies one chosen date to every non-archived unit, shows how many units will change before confirming, and follows the same date limits as FR-006 (units whose earliest record is earlier than the chosen date are skipped and listed). Each changed unit is audited (FR-008).
- **FR-008**: Changing "In service from" MUST be recorded in the audit history with actor, old value and new value.
- **FR-009**: The Units register and unit detail MUST display the "In service from" date.
- **FR-010**: When a date shows no units only because every unit starts later, the empty state SHOULD say so (for example "No units in service on this date. Earliest unit starts on Jan 2, 2027.") instead of the generic message.
- **FR-011**: The new field and the screens that use it MUST work at a 360 px viewport.

### Key Entities *(include if feature involves data)*

- **Unit**: a tricycle in the fleet. Gains an "In service from" date: the first fleet day it operates, independent of the day its row was created in the app.
- **Remittance / Daily assignment**: existing records; their dates must fall on or after the unit's "In service from" date (except saved records from before this rule, which stay valid).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The owner can make all existing units visible on a past date (for example January 1) in under 1 minute total using the bulk action, without deleting or re-adding any unit.
- **SC-002**: After setting a unit's "In service from" to January 1, 100% of dates from January 1 onward show that unit and no date before January 1 does.
- **SC-003**: The owner can record a remittance for a past date that previously showed "No units scheduled for this date." on the first attempt.
- **SC-004**: Adding a brand-new unit today takes no more steps than before (the new field is pre-filled).
- **SC-005**: Every change of a unit's "In service from" appears in the audit history with who, when, old and new date.

## Assumptions

- The behaviour the owner hit is the intentional rule FR-011a from feature 010; this feature changes that rule rather than patching a defect in it.
- A per-unit "In service from" date was chosen (confirmed by the owner) over showing every unit on every past date, because the latter would fill old dates with "Assign driver" cards and distort "N of M recorded" for dates before a unit ever ran.
- Editing "In service from" is an owner action, following the existing rules for who can edit units.
- There is no limit on how far back the date can go, other than not being after today and not being later than the unit's earliest record.
- Reports, dashboard and lists need no rule change; they already read saved remittances by date.
