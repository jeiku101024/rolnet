# Feature Specification: Approve and Reject Button Redesign

**Feature Branch**: `030-approve-reject-buttons`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "approve and reject button redesign, cursor change or highlight change on the button, animation when clicked and update screen." (Staff accounts screen, Owner settings)

## Clarifications

### Session 2027-01-01

- Q: After Reject, does the row stay showing "rejected" or disappear? → A: It stays, shows "rejected", is briefly tinted, and follows the active filter on the next load.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Clear, inviting Approve and Reject buttons (Priority: P1)

The owner opens Staff accounts and sees a pending registration. Today "Approve" and "Reject" are thin outlined boxes that look like plain text fields. They are redesigned so each reads as a real button and its meaning is obvious at a glance: Approve is the positive, filled action; Reject is the cautionary action, visibly distinct but not competing with Approve. The meaning is carried by the label and a small icon as well as color, so it is not color alone.

**Why this priority**: The redesign is the core ask and the part every owner sees every time someone registers.

**Independent Test**: Open Staff accounts with one pending registration and check that both buttons look like buttons, differ clearly from each other, and are readable without relying on color.

**Acceptance Scenarios**:

1. **Given** a pending staff registration, **When** the owner views the row, **Then** an Approve button and a Reject button appear side by side, each with a label and an icon, visually distinct from each other and from plain text.
2. **Given** an approved staff member, **When** the owner views the row, **Then** the Deactivate button matches the same redesigned look, in a neutral style.
3. **Given** a 360 px wide phone screen, **When** the owner views a pending row, **Then** both buttons remain fully visible and each is large enough to tap without hitting the other.

---

### User Story 2 - Buttons respond to pointer and keyboard (Priority: P1)

When the owner moves the pointer over Approve, Reject or Deactivate, the pointer changes to the "clickable" hand and the button's highlight changes (for example a deeper fill). A button that is being pressed shows a pressed state, and a keyboard user tabbing onto a button sees a clear focus outline. A button that cannot be used right now (already submitting) shows a blocked pointer and a dimmed look.

**Why this priority**: Feedback on hover, press and focus is what makes the buttons feel live; the owner asked for it explicitly.

**Independent Test**: Hover each button, press and hold it, and tab onto it; each state looks different from the resting state.

**Acceptance Scenarios**:

1. **Given** a pointer device, **When** the owner hovers a button, **Then** the pointer becomes a hand and the button shows a visibly different highlight.
2. **Given** the owner presses and holds a button, **When** the press is active, **Then** the button shows a pressed look distinct from hover.
3. **Given** keyboard navigation, **When** focus lands on a button, **Then** a clear focus outline is shown.
4. **Given** a touch device, **When** the owner taps a button, **Then** the pressed look shows on tap without needing hover.

---

### User Story 3 - Click animation and screen update (Priority: P1)

When the owner presses Approve, Reject or Deactivate, the button reacts right away: it shows a saving state (a small spinner and a "working" label), and both buttons in that row are locked so a second press cannot be sent. When the change finishes, the row updates on screen in front of the owner: the status badge changes, the buttons that no longer apply disappear (or Deactivate appears), and the row is briefly tinted so the owner sees which person changed. A rejected registration stays in view, clearly shown as rejected. If the change is refused, the row stays as it was and a clear notice appears.

**Why this priority**: Without visible progress and a visible result, the owner cannot tell whether the tap worked, and may tap twice.

**Independent Test**: Approve a pending registration and watch the button show progress, the badge flip to approved, Approve and Reject vanish, Deactivate appear, and the row tint briefly.

**Acceptance Scenarios**:

1. **Given** a pending registration, **When** the owner presses Approve, **Then** within 100 ms the pressed button shows a spinner and working label and both of the row's buttons are locked.
2. **Given** the approval succeeds, **When** the screen updates, **Then** the status shows approved, Approve and Reject are gone, Deactivate is offered, and the row is briefly tinted.
3. **Given** a pending registration, **When** the owner presses Reject and it succeeds, **Then** the row stays, the status shows rejected, and the row is briefly tinted; it follows the active filter on the next load.
4. **Given** an approved staff member, **When** the owner presses Deactivate and it succeeds, **Then** the status shows deactivated and the row is briefly tinted.
5. **Given** the change is refused (for example the last owner would be lost, or the connection fails), **When** the response arrives, **Then** the buttons return to normal, the row is unchanged, and the existing failure notice is shown.
6. **Given** the owner double-taps a button, **When** the second tap arrives, **Then** only one change is sent.

---

### User Story 4 - Motion respects accessibility settings (Priority: P2)

Owners who have asked their device to reduce motion get the same information without movement: the spinner stays as a simple static or fading indicator, the row tint appears as a short fade, and no scaling or travel is used.

**Why this priority**: Required by the project's motion rules, but a smaller audience than the main flow.

**Independent Test**: Turn on the device's reduce-motion setting and approve a registration; the result is visible, with only short fades.

**Acceptance Scenarios**:

1. **Given** reduced motion is on, **When** the owner presses Approve, **Then** the busy state and the changed-row tint are shown using short fades only, with no scale or travel.

---

### Edge Cases

- Two owners act on the same registration at once: the second owner's attempt is refused or reflects the new state, and their screen updates to the current status.
- The owner's connection drops mid-request: the buttons must not stay locked forever; they return to normal with the failure notice.
- A very long staff name or narrow screen: the row wraps without hiding or overlapping the buttons.
- A search or filter is active when a row changes: the changed row stays in place for now and the filter applies on the next load; the owner's search text and sort stay.
- Demo mode (no live data): the buttons show the same states; a change is refused with the existing notice and the row stays unchanged.
- Only one owner exists: Deactivate on the last approved owner is still refused with the existing notice.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Approve, Reject and Deactivate buttons on Staff accounts MUST be redesigned as clear buttons: Approve as a positive filled action, Reject as a cautionary action, Deactivate as a neutral action.
- **FR-002**: Each button MUST show a text label and a small icon, so meaning never depends on color alone.
- **FR-003**: Hovering a button with a pointer MUST change the pointer to the clickable hand and change the button's highlight.
- **FR-004**: A pressed button MUST show a pressed look distinct from hover, including on touch screens.
- **FR-005**: A button receiving keyboard focus MUST show a clear focus outline.
- **FR-006**: A button that is busy or unavailable MUST show a blocked pointer and a dimmed look, and ignore presses.
- **FR-007**: Within 100 ms of a press, the pressed button MUST show a saving state (spinner and working label) and all buttons in that row MUST be locked until the request ends.
- **FR-008**: A second press on the same row during a pending change MUST NOT send a second change.
- **FR-009**: After a successful change, the row MUST update in place to the new status, offering only the actions that now apply, and be briefly tinted to show which row changed.
- **FR-010**: After a successful Reject, the row MUST stay in place showing the rejected status with the brief tint, and only follow the active filter on the next load.
- **FR-011**: After a refused or failed change, the row MUST stay unchanged, the buttons MUST return to normal, and the existing failure notice MUST be shown.
- **FR-012**: The owner's current search text, filters, sort and page MUST be kept after any change.
- **FR-013**: Under reduced motion, all movement and scaling MUST be replaced by short fades.
- **FR-014**: Buttons MUST remain usable on a 360 px wide screen, with touch targets at least as large as the app's existing minimum and no overlap between neighbors.
- **FR-015**: Approve, Reject and Deactivate MUST keep their current rules: only owners can use them, and the last approved owner cannot be deactivated.
- **FR-016**: The redesign MUST use the app's existing color, motion and spacing tokens and introduce no new visual libraries.

### Key Entities

- **Staff account**: A registered staff member with a display name, a status (pending, approved, rejected or deactivated) and a registration date. Each status determines which actions the owner is offered.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a test with 5 owners shown a pending row, at least 4 of 5 identify which button approves and which rejects within 3 seconds, with color removed.
- **SC-002**: The pressed button shows a busy state within 100 ms of the press in 100% of attempts.
- **SC-003**: Rapid double presses result in exactly one change in 100% of attempts.
- **SC-004**: After a successful change, the owner sees the updated row and tint within 1 second on a normal connection, without reloading the page.
- **SC-005**: On a 360 px wide screen, both buttons are fully visible and tappable in 100% of pending rows, with no horizontal scrolling.
- **SC-006**: With reduced motion on, no scaling or travel occurs in any of the button states.

## Assumptions

- The scope is the Staff accounts screen (Owner settings); Approve, Reject and Deactivate are restyled together for consistency. Other screens keep their current buttons.
- "Cursor change or highlight change" is delivered as both: the hand pointer and a visible hover highlight.
- "Update screen" means the row changes in place without a manual reload; the existing page-level failure notice is reused for refusals.
- Reject has no confirmation step; the existing behavior (a fixed "Rejected by owner" reason) is unchanged.
- The owner uses a phone or desktop, with the same touch target minimum as elsewhere in the app.
- Existing motion tokens, reduced-motion rules and the row-tint treatment for saved changes are reused.
