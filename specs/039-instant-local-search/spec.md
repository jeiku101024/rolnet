# Feature Specification: Instant Search Filtering

**Feature Branch**: `039-instant-local-search`

**Created**: 2027-01-02

**Status**: Draft

**Input**: User description: "search functionality is too slow because it reloads everytime you type something. i want the search to just filter out the participants everytime you type. same functionality in the units and drivers tab"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Participant search filters as I type (Priority: P1)

On the Sinking Fund participants screen, the owner types in "Search participants". The participant cards narrow down to matching names with every keystroke. The page does not reload, show a loading or "Searching…" state, flash, or lose the typed text or cursor.

**Why this priority**: This is the screen the problem was reported on, and the largest daily-use list.

**Independent Test**: Open the participants screen, type a name one letter at a time, and confirm the cards narrow after each letter with no page reload or busy indicator.

**Acceptance Scenarios**:

1. **Given** the participants screen shows all participants, **When** the owner types "Ja", **Then** only participants whose name contains "Ja" remain, immediately.
2. **Given** a search is active, **When** the owner types more letters or deletes letters, **Then** the visible cards update on every keystroke and typing is never interrupted.
3. **Given** a search is active, **When** the owner clears it (Clear button or deleting all text), **Then** every participant is shown again at once.
4. **Given** a search matches no one, **When** the owner keeps typing, **Then** a clear "no matches" message is shown with a way to clear the search.
5. **Given** a search is active, **When** the owner chooses a different sort, **Then** the matching participants are re-ordered and the search text is kept.

---

### User Story 2 - Units search filters as I type (Priority: P2)

On the Units list, typing in the search box narrows the unit rows on every keystroke with no reload or waiting indicator.

**Why this priority**: The owner asked for the same behavior here; it must match the participants screen.

**Independent Test**: Open Units, type part of a unit name, body number, plate, or motorcycle, and confirm rows narrow after each keystroke.

**Acceptance Scenarios**:

1. **Given** the Units list is open, **When** the owner types a unit name, body number, plate, motorcycle, or status, **Then** only matching units remain immediately.
2. **Given** a search is active, **When** the owner clears it, **Then** all units return immediately.
3. **Given** a search is active, **When** the owner changes a filter, sort, or "Show archived", **Then** the search text is kept and still applies.

---

### User Story 3 - Drivers search filters as I type (Priority: P2)

On the Drivers list, typing in the search box narrows driver rows on every keystroke with no reload or waiting indicator.

**Why this priority**: Same request as Units; both lists should behave identically to participants.

**Independent Test**: Open Drivers, type part of a driver's name, and confirm rows narrow after each keystroke.

**Acceptance Scenarios**:

1. **Given** the Drivers list is open, **When** the owner types a name, phone number, or license number, **Then** only matching drivers remain immediately.
2. **Given** a search is active, **When** the owner clears it, **Then** all drivers return immediately.

---

### Edge Cases

- Leading, trailing, and repeated spaces in the search text are ignored; matching is not case-sensitive.
- Typing very quickly (or pasting text) still ends on the correct filtered list with no flicker of stale results.
- A search typed before the screen finishes loading is applied, not discarded.
- Reloading or sharing the address of a screen with an active search restores the same search and results; Back and Forward move between searches without losing typed text.
- When more matches than fit on one page exist, paging applies to the filtered results and returns to page 1 when the search text changes.
- Archived or hidden records stay excluded unless the owner has chosen to show them.
- If the participant, unit, or driver list changes elsewhere (added, edited, archived) while a search is active, the results reflect the change and the search text stays.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The participants, Units, and Drivers searches MUST update the visible results on every keystroke, without reloading the page or waiting for a server response.
- **FR-002**: While the owner types, the screen MUST NOT show a loading, "Searching…", or skeleton state, and the search box MUST keep focus and the typed text.
- **FR-003**: The participants search MUST match on participant name; the Units search on name, body number, plate, motorcycle, and status; the Drivers search on name, phone, and license number — the same fields each list matches today.
- **FR-004**: Matching MUST be case-insensitive and ignore surrounding whitespace.
- **FR-005**: Clearing the search MUST restore the full list immediately.
- **FR-006**: The search text MUST stay in the address so a reload, shared link, or Back/Forward restores it, without each keystroke causing a page load.
- **FR-007**: Changing sort, filters, or the archived toggle MUST keep the current search text applied.
- **FR-008**: A search with no matches MUST show a clear empty message with a way to clear the search.
- **FR-009**: The behavior MUST be identical on all three screens and work at a 360 px phone width.
- **FR-010**: Results MUST be the same records, in the same order, as the existing server-side search would show for the same text.

### Key Entities

- **Participant / Unit / Driver list**: The set of records already loaded for the screen; the search only narrows which of them are shown and never changes the records.
- **Search text**: What the owner typed; shown in the box, kept in the address, and applied to the list.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After each keystroke, the visible list reflects the new text in under 100 ms on a typical phone for lists of up to 200 records.
- **SC-002**: Typing a 10-character search causes zero page reloads, zero loading indicators, and zero lost keystrokes on all three screens.
- **SC-003**: For a set of sample searches, the results match the previous behavior 100% of the time.
- **SC-004**: A reloaded or shared link with an active search shows the same filtered list 100% of the time.
- **SC-005**: The owner can find a specific participant, unit, or driver by typing part of the name in under 5 seconds.

## Assumptions

- The owner's lists are small (tens to low hundreds of records), so all records for a screen can be held on the device at once.
- The participants screen already narrows cards as the owner types but still triggers a reload afterward; this feature removes that reload. Units and Drivers tables already narrow locally, so their task is to confirm and bring them to the same standard (no loading state, state kept across sort/filter changes).
- The search boxes on other lists (transactions, audit history, participant history, remittances) are out of scope, since they search very large histories that need server-side search.
- No change to which fields are searched, permissions, or stored data.
