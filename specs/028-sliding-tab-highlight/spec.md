# Feature Specification: Sliding Tab Highlight

**Feature Branch**: `028-sliding-tab-highlight`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Add a sliding highlight animation to segmented tabs: when the user switches options, the yellow selected highlight slides to the newly selected tab instead of jumping. Applies to the shared segmented toggle (Units 'List view | Daily assignment view', Sinking fund 'Transactions | Top participants | Participants', and the 'Total savings | Deposits' and 'All time | Monthly | Weekly' toggles)."

## Clarifications

### Session 2026-12-06

- Q: When reduced motion is on, should the highlight change instantly or cross-fade briefly? → A: Brief cross-fade (about 100 ms), no travel

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Highlight glides to the chosen tab (Priority: P1)

A signed-in user switches between the options of a segmented tab control (for example Units "List view" and "Daily assignment view"). The yellow highlight now glides from the old option to the new one, so the user sees which option became active instead of the highlight vanishing and reappearing.

**Why this priority**: It is the whole feature and the visible polish the owner asked for.

**Independent Test**: Open Units, press "Daily assignment view", and watch the highlight travel from "List view" to the new option within a fraction of a second, ending exactly under the pressed label.

**Acceptance Scenarios**:

1. **Given** a two-option control with the first option selected, **When** the user presses the second, **Then** the highlight moves from the first to the second option and rests fully behind the second label.
2. **Given** a three-option control with the first option selected, **When** the user presses the third, **Then** the highlight travels across the middle option in one continuous motion.
3. **Given** the highlight is mid-move, **When** the user presses another option, **Then** the highlight redirects to that option without jumping or stalling.
4. **Given** a page opens, **When** the control first appears, **Then** the highlight is already under the selected option with no slide from the start.

---

### User Story 2 - Same behavior on every segmented control (Priority: P1)

Every segmented control in the app behaves the same way: the Units view toggle, the Remittances view toggle, the Sinking fund view toggle, Total savings / Deposits, All time / Monthly / Weekly, and the option pickers inside dialogs and the report export form.

**Why this priority**: A single shared control must not leave some screens jumping and others sliding.

**Independent Test**: Visit each screen that has a segmented control and switch options; all of them slide.

**Acceptance Scenarios**:

1. **Given** any segmented control in the app, **When** the user changes the selected option, **Then** the highlight slides in the same way and at the same speed.
2. **Given** options have different label lengths (for example "Top participants" and "Participants"), **When** the highlight moves, **Then** it matches the width of the destination option when it arrives.

---

### User Story 3 - Comfortable for everyone (Priority: P2)

Users who ask their device to reduce motion do not get the slide. Keyboard users still see a clear focus indicator.

**Why this priority**: Accessibility and the project's motion rules.

**Independent Test**: Turn on the device's reduce-motion setting and switch options; the highlight changes without travelling. Tab through the control with the keyboard; the focus ring stays visible and sensible.

**Acceptance Scenarios**:

1. **Given** the user prefers reduced motion, **When** they switch options, **Then** the old highlight fades out and the new one fades in over about 100 ms, with no movement.
2. **Given** keyboard focus is on an option, **When** the user selects another option, **Then** the focus ring remains visible and the highlight slide does not hide it.

### Edge Cases

- The control wraps or resizes (rotating the phone, narrow 360 px screens, landscape): the highlight stays aligned with the selected option after the layout changes, with no stray slide.
- Selection changes because the page URL changed (back/forward, shared link) rather than a press: the highlight still ends on the correct option.
- A control hidden at first load (inside a dialog that opens later) shows the highlight in place when it appears, not sliding in from the edge.
- Pressing the already selected option does nothing and plays no motion.
- Rapid repeated presses never leave the highlight stuck between options.
- Fonts or labels loading late must not leave the highlight misaligned.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The selected-option highlight MUST move smoothly from the previously selected option to the newly selected one when the selection changes.
- **FR-002**: The highlight MUST end exactly behind the selected option, matching its position and width, for options of unequal width.
- **FR-003**: The animation MUST be shared by every segmented control in the app, with no per-screen variation in speed or style.
- **FR-004**: On first display, and whenever a control becomes visible, the highlight MUST appear on the selected option without animating.
- **FR-005**: A new selection during a move MUST retarget the highlight to the latest choice.
- **FR-006**: The motion MUST follow the project's motion rules: only opacity, scale and translate animate, the duration comes from the shared motion timings, and it never delays the response to a press.
- **FR-007**: When the user prefers reduced motion, the highlight MUST NOT travel; instead the old highlight MUST cross-fade to the new one over about 100 ms.
- **FR-008**: The highlight MUST stay aligned after resizing, rotation or label changes.
- **FR-009**: Selection behavior is unchanged: exactly one option is selected, pressing another calls the same handler, pressing the selected option does nothing, and keyboard and screen-reader behavior is preserved.
- **FR-010**: Option text stays legible over the highlight at all times, including mid-slide, using the same colors as today.
- **FR-011**: The keyboard focus ring MUST stay visible and unaffected by the highlight movement.
- **FR-012**: Everything MUST work at a 360 px viewport and in landscape.

### Key Entities

- **Segmented control**: A group of two or more options of which exactly one is selected, with a highlight marking the selection.
- **Highlight**: The yellow marker behind the selected option; its position and width follow the selected option.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every segmented control, a selection change shows the highlight travelling and ending in place in 0.35 seconds or less.
- **SC-002**: The highlight rests within 1 px of the selected option's edges after every change, at 360 px width and in landscape.
- **SC-003**: Pressing an option updates the screen's content as quickly as before the change; the animation adds no perceptible delay.
- **SC-004**: With reduced motion on, 0 controls show a travelling highlight, and every control completes its cross-fade in 0.15 seconds or less.
- **SC-005**: 100% of segmented controls in the app (all screens listed above) share the animation.

## Assumptions

- The control's look, colors, labels and selection logic stay as they are today; only the movement of the highlight is new.
- The existing shared motion timings and easing are reused; no new animation library is added.
- Content below the control (the list, board or chart) switches as it does today and is not animated in this feature.
- This spec is independent of 027 (landscape layout) and ships on its own branch.
