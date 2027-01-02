# Feature Specification: Driver Form Polish (Role Selector and Dropdown Arrows)

**Feature Branch**: `037-driver-form-polish`

**Created**: 2027-01-02

**Status**: Draft

**Input**: User description: "BUG. Look at the Role: the design looks off, there is a space and it is not divided well. Also, the dropdown arrows are so close to the right (not only in the Add driver form but in others too); there should be space from the end of the dropdown input." Design changes only; the driver fields and their required/optional rules stay exactly as they are today.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The Role selector looks divided and aligned (Priority: P1)

In Add driver, the Role selector (Primary / Backup) currently looks off: the two options sit in a narrow yellow-highlighted group that does not fill the field, leaving an empty gap on the right, and the boundary between the two options is not clear. It should look like a clean two-part control: full width of its column, the two options equal in size with a clear divider, the selected one clearly highlighted, and the same height and outline as the text fields beside it.

**Why this priority**: A visible defect in a form the owner uses often.

**Independent Test**: Open Add driver at 360 px and at desktop width; the Role control matches the height and width of its neighbours, shows two equal halves with a visible divider, and the selected half is obviously different from the other.

**Acceptance Scenarios**:

1. **Given** the Add driver form, **When** it opens, **Then** the Role control fills its column width, its two options are equal width, and Primary is shown selected.
2. **Given** the Role control, **When** the owner taps Backup, **Then** Backup becomes the selected option, Primary becomes unselected, and the change is obvious without reading labels.
3. **Given** the Role control, **When** compared with the Full name and Status fields in the same row, **Then** height, corner radius and outline look the same.
4. **Given** any other screen that uses the same option selector, **When** it is shown, **Then** it gets the same improved look without losing keyboard or screen-reader behaviour.

---

### User Story 2 - Dropdown arrows have breathing room everywhere (Priority: P1)

In every form and dialog, the small arrow on a dropdown sits hard against the right edge (for example the Status dropdown in Add driver). It should sit inside the field with the same comfortable space from the right edge that the list toolbars already have, and long option text must never run under the arrow.

**Why this priority**: Visible polish across the whole app; the user said it is not only in this form.

**Independent Test**: Open every screen that has a dropdown in a form or dialog; the arrow sits clear of the right edge with consistent spacing at 360 px and at desktop width, and a long selected option is cut off before the arrow instead of overlapping it.

**Acceptance Scenarios**:

1. **Given** the Status dropdown in Add driver, **When** it is shown, **Then** the arrow has visible space from the right edge, matching the dropdowns in list toolbars.
2. **Given** any dropdown in any form, dialog or filter in the app, **When** it is shown, **Then** it uses the same arrow position and the same right-side spacing.
3. **Given** a dropdown whose selected option text is long, **When** it is shown at 360 px, **Then** the text is shortened before reaching the arrow and never overlaps it.
4. **Given** a dropdown that is disabled or shows a validation error, **When** it is shown, **Then** the arrow spacing is unchanged and the disabled/error styling still applies.

---

### Edge Cases

- Dropdowns inside a narrow 360 px dialog, in landscape phone layout, and with browser zoom: arrow spacing stays consistent.
- The Role selector beside a field that shows a validation error message: the row stays aligned.
- Role selector used with keyboard only or a screen reader: one option is selected at a time and it is announced as "Role".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Role selector MUST fill the width of its column, show its options at equal width separated by a clear divider, visibly mark the selected option, and match the height, corner radius and outline of neighbouring text fields.
- **FR-002**: The Role selector MUST remain operable by keyboard and announced correctly by screen readers, and its selection MUST still be what gets saved.
- **FR-003**: The same improved look MUST apply to every other place that uses this option selector.
- **FR-004**: Every dropdown used in a form or dialog in the app MUST draw its arrow inside the field with consistent space from the right edge, the same as the dropdowns in list toolbars.
- **FR-005**: Text in a dropdown MUST never run under the arrow; long text is shortened before it.
- **FR-006**: Disabled and error states of dropdowns and the Role selector MUST keep working with the new look.
- **FR-007**: All of the above MUST work at a 360 px viewport, in landscape phone layout and on desktop, using existing design tokens and components only.
- **FR-008**: No data, validation or behaviour changes: Add driver's fields, which of them are required, what is saved, and every other driver rule remain exactly as today.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a side-by-side review of Add driver at 360 px and desktop, the Role selector is the same height as its neighbouring fields and fills its column.
- **SC-002**: Two people can tell which Role option is selected at a glance without reading the labels.
- **SC-003**: In a review of every form, dialog and filter that contains a dropdown, 100% show the arrow with the same clear space from the right edge, at 360 px and desktop widths.
- **SC-004**: No long dropdown value overlaps its arrow at 360 px.
- **SC-005**: Existing tests for driver forms and dropdown behaviour still pass unchanged.

## Assumptions

- This is a visual-only change; no database, validation or business-rule changes. Licence number, contact number and licence expiry stay required, as they are today (the earlier idea of making them optional is dropped from this spec).
- The list-toolbar dropdowns already have the intended arrow spacing and serve as the reference.
- The Role selector fix is spacing, width, divider and selected state only; the values it saves do not change.
- The project design rules apply: existing tokens and components only, no new libraries, no hex colours or arbitrary sizes.
