# Feature Specification: Add Multiple Participants to the Sinking Fund

**Feature Branch**: `033-sf-add-multiple-participants`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Allow to add multiple drivers or names in the add participant for sinking fund."

## Overview

Today the sinking fund "Add participant" form adds exactly one person per save: the owner either imports one driver or types one name. Enrolling a group (for example every driver at the start of a savings year) means opening and saving the form once per person. This feature lets the owner build a list of several people inside the same form, mixing drivers picked from the driver list and names typed by hand, and save them all in one step. Each person still becomes a separate participant that starts with ₱0.00 savings, exactly as if added one by one.

## Clarifications

### Session 2027-01-01

- Q: Should the Notes field stay in the Add participant form? → A: No. Participant notes are never shown anywhere in the app, so the field is removed; the form is just the list of people.
- Q: Should the driver picker have an "Add all drivers" shortcut? → A: Yes. It fills the list with every driver who is not yet a participant; the owner can remove any before saving.
- Q: How many people can be added in one save? → A: 50.
- Q: How should the Name box and "Clear driver" behave, given that clearing a driver left its name behind and saved an unlinked duplicate? → A: Drivers and typed names are separate. A picked driver is shown as a removable chip and never fills a Name box; typed names live in their own rows. Removing a chip removes the entry completely. There is no "Clear driver" link and no auto-fill. Save is enabled as soon as the list has at least one entry.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Import several drivers at once (Priority: P1)

The owner opens "Add participant", opens the "Import from drivers" picker, and selects more than one driver. Every selected driver appears as a removable chip (name shown, with an × to remove) and the Name box is not filled in. The owner saves once and all of them become participants, each linked to their driver record.

**Why this priority**: Enrolling the fleet's drivers is the most common bulk case and is the core of the request.

**Independent Test**: Open the form, select three drivers who are not yet participants, save once, and confirm three new participants appear, each linked to its driver and showing ₱0.00 savings.

**Acceptance Scenarios**:

1. **Given** three drivers who are not participants, **When** the owner selects all three and saves, **Then** three participants are created, each linked to its driver, and one confirmation reports how many were added.
2. **Given** a driver already selected in the list, **When** the owner opens the picker again, **Then** that driver is not offered again and cannot be added twice.
3. **Given** a driver who is already a participant, **When** the owner opens the picker, **Then** that driver is not offered (same as today).
4. **Given** several drivers in the list, **When** the owner removes one before saving, **Then** only the remaining people are created.
5. **Given** one driver chip and no typed names, **When** the owner looks at the form, **Then** Save is already enabled and saves that one linked participant.
6. **Given** a driver chip, **When** the owner taps its ×, **Then** the entry disappears completely and no name is left behind.
7. **Given** five drivers who are not participants, **When** the owner taps "Add all drivers", **Then** all five appear in the list, and drivers already in the list are not duplicated.
8. **Given** more available drivers than the batch limit, **When** the owner taps "Add all drivers", **Then** the list is filled up to the limit and the form says how many were left out.

---

### User Story 2 - Add several typed names (Priority: P1)

The owner can also add people who are not drivers. The form has a separate "Other names (not drivers)" section with "Add another name", which adds a new empty name row. The owner types a name in each row and saves once; every non-empty name becomes a participant with no driver link.

**Why this priority**: Participants are often, but not always, drivers, so multi-add must work for plain names too.

**Independent Test**: Open the form, type a name, add two more name rows and fill them, save once, and confirm three unlinked participants are created.

**Acceptance Scenarios**:

1. **Given** the form is open, **When** the owner adds two extra name rows and fills all three, **Then** saving creates three participants with no driver link.
2. **Given** a name row left empty among filled rows, **When** the owner saves, **Then** the empty row is ignored and the rest are created.
3. **Given** every row is empty, **When** the owner saves, **Then** nothing is created and the form asks for at least one name.

---

### User Story 3 - Mix drivers and names, and recover from problems (Priority: P2)

The owner combines imported drivers and typed names in one list and saves. If any entry has a problem (duplicate within the list, name that already exists as a participant, invalid name), the form shows which entry is wrong and saves nothing until it is fixed, so the owner never ends up with a half-added group.

**Why this priority**: Makes the bulk flow safe and predictable; the happy paths above already deliver value without it.

**Independent Test**: Put two entries with the same name in the list and save; confirm an error points at the duplicate, no participant is created, and after fixing it all entries save.

**Acceptance Scenarios**:

1. **Given** two entries with the same name in the list, **When** the owner saves, **Then** the duplicate entry is flagged and nothing is saved.
2. **Given** a typed name that matches an existing participant, **When** the owner saves, **Then** the entry is flagged with the same kind of message the single-add form uses today and nothing is saved.
3. **Given** a failure while saving, **When** the error is shown, **Then** no participant from this batch exists and the list the owner built is still in the form.
4. **Given** a mixed list of two drivers and two typed names, **When** the owner saves, **Then** four participants are created, two linked and two not.

---

### Edge Cases

- Adding exactly one person still works as today, with no extra steps required.
- Picking a driver never fills a name box; removing a driver chip removes that entry only and leaves typed names untouched. There is no separate "clear driver" step, so a driver's name can never be saved as an unlinked participant by leftover text.
- A typed name that matches the name of a driver who is not yet a participant is flagged with a prompt to pick that driver from the list instead, so the person is not added unlinked by mistake.
- A very long list: the list scrolls inside the form and the Save button stays reachable at a 360 px viewport.
- The owner closes the form with entries in the list: nothing is saved; reopening starts empty.
- Leading/trailing spaces in names are ignored when checking for duplicates and empty names.
- Double tapping Save does not create duplicates.
- A driver who becomes a participant in another session while the form is open is reported on save as a problem naming that driver, not silently duplicated.
- Two different drivers with the same full name: the second is flagged with a message naming the name ("Two drivers are named X. Rename one in Drivers first.") and nothing is saved, because participant names must be unique.
- A different person who shares an available driver's name cannot be added as a non-driver while that driver is not yet a participant; the owner adds the driver from the list instead, or renames the driver record first.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Add participant form MUST let the owner select more than one driver from "Import from drivers" in a single visit to the form.
- **FR-002**: The Add participant form MUST let the owner add more than one typed name via an "Add another name" action, and remove any row before saving.
- **FR-003**: Drivers and typed names MUST be combinable in one list and saved together.
- **FR-004**: Every entry MUST be visible with its name and a way to remove it before saving: selected drivers as removable chips, typed names as rows with a remove control.
- **FR-017**: Picking a driver MUST NOT fill or change any name box, and the form MUST NOT offer a separate "Clear driver" action; removing the chip is the only way to undo a pick.
- **FR-018**: Save MUST be enabled whenever the list has at least one valid entry (a driver chip alone is enough), and the button label states the count (for example "Save 5 participants").
- **FR-019**: A typed name that matches the name of any driver who is not yet a participant (whether or not that driver is already in the list) MUST be flagged with a prompt to pick that driver instead, and nothing is saved until resolved.
- **FR-005**: A driver MUST NOT be offered if already a participant, and MUST NOT be selectable twice in the same list.
- **FR-006**: Saving MUST create one participant per entry, each starting with ₱0.00 savings, with driver-imported entries linked to their driver and typed entries unlinked.
- **FR-007**: Saving MUST be all-or-nothing: if any entry is invalid, no participant from the batch is created, and the form identifies the offending entry.
- **FR-008**: Empty name rows MUST be ignored; if no entries remain the form MUST ask for at least one name.
- **FR-009**: Names MUST follow the same rules as single add (required, trimmed, no duplicate of an existing participant), and additionally MUST NOT repeat within the list (case-insensitive).
- **FR-010**: The Add participant form MUST NOT include a Notes field; new participants are created without notes.
- **FR-011**: The owner MUST be shown one confirmation stating how many participants were added.
- **FR-012**: Each created participant MUST be recorded and audited exactly as a participant added individually is today.
- **FR-013**: A batch MUST be limited to 50 entries, with a clear message when the limit is reached.
- **FR-014**: The form MUST remain usable at a 360 px viewport and with touch input.
- **FR-015**: Only users who can add participants today MUST be able to use the multi-add flow.
- **FR-016**: The driver picker MUST offer an "Add all drivers" action that adds every driver who is not yet a participant and not already in the list, up to the batch limit, and says how many were left out if the limit is hit. It is hidden or disabled when no such drivers remain.

### Key Entities *(include if feature involves data)*

- **Participant**: a person in the fund with a name, optional link to a driver, and savings starting at ₱0.00. Unchanged; this feature only changes how several are created at once.
- **Batch entry (form only)**: a pending entry in the form, either a driver chip or a typed name row; it is not stored until saved.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The owner can enroll 10 drivers in under 1 minute, versus repeating the form 10 times.
- **SC-002**: Adding N participants takes a single save action instead of N.
- **SC-003**: In testing, 100% of batches with an invalid entry result in zero participants created and a message naming the bad entry.
- **SC-004**: Adding a single participant takes no more steps than it does today.
- **SC-005**: The form is fully usable, with Save reachable, at 360 px width with a 50-entry list.

## Assumptions

- "Multiple drivers or names" means both imported drivers and typed names, and they can be mixed.
- The existing stored notes value on participants is left untouched (no data change); it is simply no longer asked for when adding.
- The existing driver-link and duplicate-name rules from single add are reused unchanged, including who may add participants (any approved user, not owner-only).
- Sharing a name with an available driver blocks a typed entry (FR-019); this limitation is accepted to prevent accidental unlinked duplicates of drivers.
- A 50-entry cap is enough for a tricycle fleet with room to grow and keeps the all-or-nothing save quick.
- Editing or removing participants after creation is out of scope.
- The feature reuses the existing dialog, inputs, and searchable picker styles; no new look is introduced.
- Branch: no `033-*` branch was created because the working tree holds uncommitted 031/032 work; create the branch before implementing.
