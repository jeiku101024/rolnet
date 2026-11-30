# Feature Specification: Sign-in and Registration Form Feedback

**Feature Branch**: `024-auth-form-feedback`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "login/register page enhancement: 1. when either password or email is wrong, do not clear the fields. just maintain the warning/error message logic. 2. when clicking sign in the button will be 'Signing In' while having a loading icon. 3. (left blank)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Keep what I typed after a failed sign-in (Priority: P1)

A staff member enters their email and password on the sign-in page. One of them is wrong (or the account is not yet approved). Today the page comes back with both fields emptied, so they must retype everything, on a phone, to fix a single typo. After this change the page shows the same error message as before, but the email they typed is still in the field so they only correct what is wrong.

**Why this priority**: Retyping both fields on a small touch keyboard after every typo is the biggest daily annoyance on the sign-in page.

**Independent Test**: Submit the sign-in form with a valid email and a wrong password. Confirm the existing error message appears and the email field still contains the typed value.

**Acceptance Scenarios**:

1. **Given** the user typed an email and a wrong password, **When** sign-in fails, **Then** the same error message as today is shown and the email field still contains what they typed.
2. **Given** a failed sign-in, **When** the page re-displays, **Then** the user can edit the email or password directly and submit again without retyping the other field.
3. **Given** a failed sign-in, **When** the page re-displays, **Then** the password field is not left visibly filled in, and the password field is the one focused so the user can retype it at once. *(Password handling: see Assumptions.)*
4. **Given** a successful sign-in, **When** the user is taken to the app, **Then** no entered values are retained or shown anywhere.

---

### User Story 2 - Clear "Signing in…" feedback while waiting (Priority: P1)

When the user taps the sign-in button, the button changes its label to "Signing in…" and shows a spinning loading icon, and cannot be pressed again, until the result arrives. This tells them the tap registered, especially on slow mobile connections.

**Why this priority**: Without feedback users tap repeatedly or assume nothing happened.

**Independent Test**: Submit the sign-in form on a throttled connection and confirm the button label, loading icon, and disabled state appear immediately and disappear when the result arrives.

**Acceptance Scenarios**:

1. **Given** the user has filled in the form, **When** they tap the sign-in button, **Then** within one moment the button reads "Signing in…" with a loading icon and further taps do nothing.
2. **Given** sign-in fails, **When** the page re-displays with the error, **Then** the button returns to its normal "Sign in" label, enabled, with no loading icon.
3. **Given** sign-in succeeds, **When** the user is being taken to the app, **Then** the button stays in the "Signing in…" state until the new page appears.
4. **Given** demo mode is on, **When** the user signs in with the demo form, **Then** the same "Signing in…" button behavior applies.

---

### User Story 3 - Same behavior on the registration page (Priority: P2)

The page title of the request covers "login/register". The registration form gets the same two improvements: after a failed submission the name and email stay filled in, and the submit button shows "Submitting…" with a loading icon while the request is in flight.

**Why this priority**: Consistency, and registration has the same retyping problem, but it is used far less than sign-in.

**Independent Test**: Submit the registration form with an invalid password. Confirm the error message appears with the name and email retained, and that the button showed a loading state during submission.

**Acceptance Scenarios**:

1. **Given** a registration fails (for example a too-short password or an email already in use), **When** the page re-displays, **Then** the existing error message is shown and the display name and email still contain what was typed.
2. **Given** the user taps the registration button, **When** the request is in flight, **Then** the button reads "Submitting…" with a loading icon and cannot be pressed again.
3. **Given** registration succeeds, **When** the user lands on the sign-in page, **Then** the sign-in form starts empty.

---

### Edge Cases

- User reloads or navigates away and back after a failure: fields start empty; entered values are only kept for the immediate failed attempt.
- Error shown is unrelated to credentials (for example a temporary service problem): fields are still kept so the user can simply retry.
- User double-taps the button: only one sign-in attempt is made.
- Browser autofill or a password manager filled the fields: values are preserved the same way as typed ones.
- Very slow or dropped connection: the button must not stay in the loading state forever; when the attempt ends in any error the button returns to normal.
- Entered email must never appear in the page address or anywhere it could be shared or logged in a visible way.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: After a failed sign-in, the system MUST show the same error message logic that exists today (message wording and conditions unchanged).
- **FR-002**: After a failed sign-in, the email field MUST still contain the value the user entered.
- **FR-003**: After a failed sign-in, the password field MUST be empty and ready for input, and keyboard focus MUST be placed on it. *(See Assumptions.)*
- **FR-004**: Upon tapping the sign-in button, the button MUST immediately display "Signing in…" with a loading icon and MUST ignore further presses until the attempt finishes.
- **FR-005**: When a sign-in attempt ends in an error, the button MUST return to "Sign in", enabled, with no loading icon.
- **FR-006**: The "Signing in…" state MUST also apply to the demo-mode sign-in form.
- **FR-007**: After a failed registration, the system MUST keep the display name and email as entered, leave the password empty, and show the existing error message.
- **FR-008**: Upon tapping the registration button, the button MUST display "Submitting…" with a loading icon and ignore further presses until the attempt finishes.
- **FR-009**: Entered values MUST NOT be retained after a successful sign-in or registration, nor after the page is reloaded fresh.
- **FR-010**: The loading state MUST be announced to assistive technology (the button's busy/disabled state and changed label are exposed).
- **FR-011**: The loading icon and layout MUST fit and remain usable at a 360 px wide screen, with no change in button size when the label changes.
- **FR-012**: Neither the email nor the password MUST ever be placed in the page address.

### Key Entities

- **Sign-in attempt**: A single submission of email and password; has a result of success or a specific error.
- **Registration attempt**: A single submission of display name, email and password; has a result of success or error.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After a failed sign-in, 100% of the time the email the user typed is still present and only the password needs retyping.
- **SC-002**: A user correcting a mistyped password after a failed sign-in can resubmit with one field entry rather than two.
- **SC-003**: After tapping Sign in, the "Signing in…" label and loading icon are visible within 0.2 seconds, 100% of the time.
- **SC-004**: Rapid repeated taps on the button never produce more than one sign-in attempt.
- **SC-005**: No entered credentials appear in the page address, and no values are retained after a successful sign-in.
- **SC-006**: Both pages remain fully usable at 360 px wide.

## Assumptions

- **Item 3 of the request was left blank.** No third change is included; add it later with `/speckit-clarify` if one was intended.
- **Password is deliberately cleared** after a failure (confirmed by the user on 2026-11-30), while "do not clear the fields" is applied to the email (and display name on registration). Keeping a typed password visible or stored after a failure is a security weakness, and the browser's password manager handles refill. If the user wants the password kept too, this changes FR-003 and Story 1 scenario 3.
- The wording is "Signing in…" (sentence case with an ellipsis), matching the app's existing text style, rather than "Signing In".
- The registration page gets the same improvements because the request title says "login/register".
- Error message text and the conditions that trigger it do not change.
- Demo mode's sign-in form is covered because it is the same page for demo users.
- Data rules (centavos, soft delete, migrations) do not apply: no data model or database change is involved.
