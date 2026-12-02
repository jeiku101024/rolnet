# Feature Specification: Security and Cross-Device Hardening

**Feature Branch**: `026-security-responsive-hardening`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Security enhancements. Do round checks for every page, elements, routes, etc. and everything. Check also if there are gaps, security gaps, loopholes, etc. in the code that will cause damage in the future. also ensure that everything is responsive in every device and no issues when rendered on other devices. Do what makes it compatible and no frontend issues, browser issues, security issues. Please do so help me."

## Overview

ROLNET holds a small fleet's money, driver records, and compliance documents. This feature is a full
review of the app, followed by fixes. It covers every page, every download and data endpoint, every
form and button, and every database access rule. It has two goals:

1. **Nobody can see or change data they should not.** This covers people who are signed out, signed
   in but not yet approved, staff, and owners. Nobody can break the app's money records by going
   around the screens.
2. **Every screen works on the phones, tablets, and browsers the fleet actually uses.** There is no
   sideways scrolling, no clipped or overlapping content, and no broken controls.

The feature adds no new business capability. Its output is (a) a short findings list, (b) a fix
for every finding rated high or critical, and (c) a few checks that run automatically so the same
gaps cannot come back unnoticed.

## Clarifications

### Session 2026-11-30

- Q: If blocking all inline scripts makes every page build fresh on each visit (slightly slower loads), accept that? → A: B. Partial: remove `eval` permission only, keep allowing inline scripts, and keep today's page caching and speed.
- Q: Which devices and browsers will the owner and staff actually use? → A: Android phone with Chrome, plus a laptop or desktop with Chrome.
- Q: How should the app handle repeated password guessing on sign-in? → A: Use the sign-in service's built-in slow-down plus a strong-password rule. There is no app-level lockout, and failed sign-ins are not recorded in the audit trail.
- Q: How much paperwork and automated checking should this feature produce beyond the fixes? → A: B. Lean: one findings list, plus automatic checks for missed role checks, unprotected database functions, and sideways scrolling at 360 px. There is no per-screen access table or inventory document.
- Q: Should the app sign people out automatically after a period of no use? → A: B. Sign out after 7 days without opening the app.

### Session 2026-12-01

- Q: Should staff keep read-only access to the Drivers list, driver profiles, and the Units list (as designed in feature 012)? → A: Yes, keep it. Changes on those pages stay owner-only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Access matches each person's role everywhere (Priority: P1)

An owner trusts that a signed-out visitor, someone who registered but was never approved, and a staff
member can each reach only what their role allows. This holds whether they use the screens, type a
page address directly, open a download link, or send requests to the app's data endpoints by hand.

**Why this priority**: A single unguarded page or endpoint can expose fleet earnings, driver personal
details, or compliance files, or let someone change payment records. That damage is real and may
not be reversible. Everything else depends on this being right.

**Independent Test**: For each role (signed out, unapproved, staff, owner), visit every page address and
call every download and data endpoint directly. Check what each one returns against the access rules
in FR-002. There must be zero mismatches.

**Acceptance Scenarios**:

1. **Given** a signed-out visitor, **When** they open any app page other than sign-in and register
   by typing its address, **Then** they are sent to sign-in and see no fleet data, not even briefly
   while the page loads.
2. **Given** a registered user whose access has not been approved, **When** they open any page or
   call any data or download endpoint, **Then** they see the "access not granted" screen or receive
   a refusal, and no fleet data is returned.
3. **Given** a staff member, **When** they open an owner-only page (dashboard, audit, documents,
   drivers, units, staff settings) or call an owner-only action, **Then** they are refused with a
   plain-language message, and nothing is changed.
4. **Given** any signed-in user, **When** they change an ID in a page address or request to point
   at a record they may not see, **Then** they get the same "not found" response as for a record
   that does not exist. The response does not reveal whether the record exists.
5. **Given** a staff member, **When** they try to approve themselves, raise their own role, or edit
   the audit trail, **Then** the attempt is refused and the refused attempt leaves the audit trail
   unchanged.

---

### User Story 2 - Money and records cannot be corrupted by crafted input (Priority: P1)

Every value that reaches the app is checked before anything is saved. This covers form fields, page
addresses, uploaded files, and request bodies. A user who edits a request by hand, double-submits,
or replays an old request cannot create negative or impossible amounts, cannot hard-delete records,
and cannot overwrite someone else's newer changes without being told.

**Why this priority**: The fleet's financial history is the product. Silent corruption, such as a
duplicated payment, a wrong-sign amount, or a lost edit, is as harmful as a data leak and harder to
notice.

**Independent Test**: Send hand-crafted requests to each write action and endpoint. Include missing
fields, wrong types, oversized text, negative or fractional money, script text, replayed idempotency
keys, stale version tags, and requests from another site. Confirm that each one is rejected with a
clear message, or is handled safely, and that the stored data is unchanged.

**Acceptance Scenarios**:

1. **Given** any money field, **When** a user submits a negative, fractional-centavo, non-numeric, or
   out-of-range value by editing the request, **Then** the save is rejected and nothing is stored.
2. **Given** a write request sent from another website, **When** it reaches the app, **Then** it
   is rejected and nothing is saved.
3. **Given** a user who submits the same payment twice, quickly or by replaying it, **When** both
   requests arrive, **Then** only one payment is recorded.
4. **Given** two people editing the same record, **When** the second saves after the first,
   **Then** the second is told that the record changed and their save does not silently overwrite it.
5. **Given** text containing script or markup in any free-text field, **When** it is later shown
   on any page, in a download, or in a spreadsheet export, **Then** it shows as plain text. It never
   runs, and it never acts as a spreadsheet formula.
6. **Given** a document upload, **When** the file is not an allowed type, is larger than the size
   limit, or claims one type but contains another, **Then** it is rejected before it is stored.

---

### User Story 3 - Every screen works on every supported device and browser (Priority: P2)

An owner or staff member can open any page on a budget Android phone or a desktop browser, both using Chrome, and complete every
task. Other browsers and tablets get a best-effort check. Nothing spills off the screen, no text is cut off, no button is
hidden behind another element, and dialogs, date pickers, tables, and downloads all behave correctly.

**Why this priority**: The fleet runs on phones in the field. A layout or browser bug blocks daily
work, but it does not expose or corrupt data, so it ranks below Stories 1–2.

**Independent Test**: Use the screen widths and browsers in FR-020 and FR-021. Open every page and
every dialog in every role, and complete each page's primary action. Record any horizontal scroll,
overlap, clipped text, unreachable control, or broken feature.

**Acceptance Scenarios**:

1. **Given** a 360 px-wide phone screen, **When** any page, dialog, sheet, or overlay is opened,
   **Then** there is no horizontal page scroll, all text is readable without zooming, and every
   control is reachable.
2. **Given** a phone rotated to landscape, or a tablet, **When** any page is used, **Then** the
   layout adapts without overlapping or hidden content.
3. **Given** an Android phone using Chrome, **When** a user focuses a form field, **Then** the
   on-screen keyboard does not cover the field being typed in, and the bottom navigation stays above
   the system navigation bar.
4. **Given** any supported browser, **When** a user downloads a report or spreadsheet, **Then** the
   file arrives with the correct name and opens correctly.
5. **Given** a user with a larger system font size (up to 200% text zoom), **When** they use any
   page, **Then** content reflows and stays usable.
6. **Given** a user who navigates by keyboard or screen reader, **When** they move through any page,
   **Then** every control can be reached, shows a visible focus indicator, and has an
   understandable name.

---

### User Story 4 - The app protects itself in the browser and on the network (Priority: P2)

The app tells browsers to apply strict protections. It cannot be embedded in another site, it loads
scripts only from itself, it forces encrypted connections, and it does not leak data through caches,
page addresses, error messages, or saved downloads on shared devices.

**Why this priority**: These protections make Stories 1–2 harder to bypass, and they limit the damage
if another bug is ever introduced. They are a second layer, so they rank P2.

**Independent Test**: Inspect the protection settings and caching rules sent with every page and
download. Trigger errors on purpose and read what they reveal. Sign out on a shared browser and use
Back and the browser history to try to view earlier pages.

**Acceptance Scenarios**:

1. **Given** any page or download, **When** a browser receives it, **Then** it carries protections
   against embedding in other sites, content-type guessing, mixed or unencrypted loading, and
   unapproved scripts.
2. **Given** a signed-in user who signs out on a shared device, **When** the next person presses Back
   or opens the history, **Then** no earlier page with fleet data is shown from cache.
3. **Given** any error, **When** it is shown to the user or returned by an endpoint, **Then** it
   uses plain language and contains no internal details: no stack traces, query text, table names,
   or keys.
4. **Given** the sign-in or register forms, **When** someone repeatedly guesses passwords, **Then**
   the sign-in service slows down further attempts, the account is never locked, and the message does
   not reveal whether an email is registered.
5. **Given** a sign-in redirect, **When** its "return to" target points outside the app, **Then**
   the user is sent to the app's home page instead.

---

### User Story 5 - Gaps stay closed after this feature ships (Priority: P3)

Future changes are protected by a few automatic checks. These checks fail when a new page,
endpoint, database function, or layout breaks the rules in this feature.

**Why this priority**: The review is only lasting if regressions are caught. This adds value only
after Stories 1–4 are done.

**Independent Test**: On purpose, add a page or endpoint without a role check, a database function
that anyone can run, or a component that overflows at 360 px. Confirm that the automatic checks fail.

**Acceptance Scenarios**:

1. **Given** a new page or endpoint without an access rule, **When** the checks run, **Then** they
   fail and name the unguarded surface.
2. **Given** a new database function that any signed-in or anonymous user can run without a caller
   check, **When** the database tests run, **Then** they fail.
3. **Given** a page that scrolls sideways at 360 px, **When** the layout checks run, **Then** they
   fail and name the page.

---

### Edge Cases

- A session expires mid-task, for example while a form is half-filled. The user is told to sign in
  again. After they sign in, they return to the same page. Nothing is half-saved.
- A user opens the app 7 days or more after they last used it on that device. They must sign in
  again, and their data is never shown first.
- A user's role is changed or revoked while they are signed in. Their next request is judged against
  the new role, not a cached one.
- Demo mode is accidentally turned on for a production deploy. The deploy build refuses it, and if
  it still reaches a running production app, the app ignores it and behaves normally.
- Page addresses with malformed IDs, very long values, or encoded characters return a normal "not
  found" or "bad request" page, not an error dump.
- The scheduled cleanup endpoint is called without its secret, or with a wrong one. It refuses, and
  the failure looks the same in both cases.
- A downloaded spreadsheet contains a driver name or note that starts with `=`, `+`, `-`, or `@`. The
  value must not run as a formula when the file is opened.
- A soft-deleted record is requested by direct address. It is treated as not found except where a
  restore screen deliberately shows it.
- Slow or dropped mobile connections during a save either complete once or fail clearly, and never
  produce duplicates.
- Very long names, plate numbers, notes, or amounts wrap or truncate cleanly and do not break the
  layout.
- Signing in and out in several open tabs does not leave a stale tab able to save changes as the
  previous user. The server checks the signed-in user on every save, so a stale tab's save is judged
  as whoever is signed in now, or refused if no one is. This is confirmed by hand in the
  walkthrough.

## Requirements *(mandatory)*

### Functional Requirements

**Review and findings**

- **FR-001**: The review MUST cover every page, dialog, form, data endpoint, download endpoint,
  scheduled-job endpoint, redirect, and database function the app can call. There is no separate
  inventory document.
- **FR-002**: The access rules are:
  - A signed-out visitor sees only sign-in and register.
  - An unapproved user sees only the "access not granted" screen.
  - Staff use the operations pages: remittances, expenses, maintenance, and sinking fund. They may
    also view the Drivers list, a driver's profile, and the Units list (read-only, as designed in
    feature 012). Changes on those pages stay owner-only.
  - The owner uses everything, including dashboard, audit, documents, drivers, units, and staff
    settings.

  The rules may be narrowed where existing permissions already restrict an action further. No
  per-screen access table is produced.
- **FR-003**: The feature MUST keep one short findings list. Each entry records what was found, how
  bad it is (critical, high, medium, or low), and whether it was fixed or deferred, with a reason if
  deferred.
- **FR-004**: All critical and high findings MUST be fixed within this feature. Medium findings MUST
  be fixed, or deferred with a written reason. Low findings MAY be deferred.

**Access control**

- **FR-005**: Every page and endpoint MUST enforce the access rules in FR-002 on the server. It MUST
  NOT depend on a button or menu item being hidden.
- **FR-006**: Database access rules MUST independently enforce the same rules. If the app has a bug,
  the data layer must still refuse access it should not allow.
- **FR-007**: No database function MAY be callable by anonymous users. A function that signed-in
  users can call MUST check the caller's role before acting.
- **FR-008**: Requests for records the caller may not see MUST look the same as requests for
  records that do not exist.
- **FR-009**: A role change or revocation MUST take effect on the user's next request.
- **FR-010**: Demo mode MUST NOT show real data or skip any access rule. It MUST be impossible to
  turn on in a production deploy: the deploy build refuses the demo setting, and a running
  production app ignores it.

**Input, data, and file safety**

- **FR-011**: Every write MUST check every input on the server for type, required fields, length,
  allowed values, and money range and sign, then reject invalid input with a message that says how
  to fix it.
- **FR-012**: Every write MUST reject requests that come from other sites.
- **FR-013**: Money-changing writes MUST be safe to retry. A repeated or replayed request MUST NOT
  record money twice.
- **FR-014**: Edits to existing records MUST detect concurrent changes and MUST NOT silently
  overwrite a newer version.
- **FR-015**: User-entered text MUST show as plain text everywhere: pages, downloads, and
  spreadsheet exports. In exported spreadsheets, values MUST NOT run as formulas.
- **FR-016**: Uploaded files MUST be checked for an allowed type by their actual content, not only
  by their name, and for a size limit. Stored files MUST be reachable only by users allowed to see
  that document, and only through short-lived links.
- **FR-017**: No normal app flow MAY hard-delete a business record.

**Browser, session, and network protections**

- **FR-018**: Every response MUST tell browsers to block embedding in other sites, block
  content-type guessing, use encrypted connections only, limit referrer data, turn off browser
  features the app does not use (such as camera, microphone, and location), and load scripts only
  from the app itself. Permission to run dynamically built code (`eval`) MUST be removed. Inline
  scripts stay allowed, so pages keep today's caching and speed. The written reason is that the app
  has one or two trusted users and already shows typed text as plain text.
- **FR-019**: Pages and downloads that contain fleet data MUST NOT be stored by shared or browser
  caches in a way that shows them after sign-out.
- **FR-019a**: Errors shown to users or returned by endpoints MUST use plain language and MUST NOT
  include internal details.
- **FR-019b**: Sign-in and registration MUST rely on the sign-in service's built-in slow-down for
  repeated attempts, and that slow-down MUST be confirmed as turned on. The app MUST NOT lock
  accounts. New and changed passwords MUST be at least 10 characters and MUST NOT appear on a bundled list of the most common
  passwords. The list is bundled because the sign-in service's leaked-password check is not free. Sign-in and register messages MUST NOT reveal whether an email is registered.
- **FR-019c**: Any "return to" or redirect target MUST stay inside the app.
- **FR-019d**: Secrets, including the service key, the scheduled-job secret, and database
  credentials, MUST never reach the browser, page source, logs, or version control.
- **FR-019e**: A sign-in MUST end after 7 days in which the app was not opened on that device. The
  next visit after that goes to sign-in, and the user returns to the page they asked for once they
  sign in. A form saved after the 7 days saves nothing and leads to sign-in with the same message.
  Using the app within the 7 days restarts the count.

**Responsive and browser compatibility**

- **FR-020**: Every page, dialog, sheet, overlay, and table MUST be usable without horizontal page
  scroll on these screen widths: 360 px and 412 px (Android phones, portrait and landscape), and
  1280 px or wider (desktop). Tablet widths (768 px and 1024 px) are spot-checked on the main pages
  only.
- **FR-021**: The primary browsers are Chrome for Android and Chrome on a laptop or desktop. Every
  page's primary action MUST work on the current and previous major versions of both. Edge, Firefox,
  Samsung Internet, and Safari are best effort: one pass over the main pages, where only blocking
  bugs are fixed.
- **FR-022**: On Android Chrome, the on-screen keyboard MUST NOT hide the active form field. This
  is checked by hand on a real phone. The same behavior on iOS Safari is best effort.
- **FR-023**: Touch targets for primary controls MUST be at least 44 × 44 px. All text MUST stay
  readable and usable at 200% text zoom.
- **FR-024**: Every interactive element MUST have an accessible name, and this is checked
  automatically. Every interactive element MUST be reachable by keyboard and show a visible focus
  state. Text color contrast MUST meet WCAG 2.1 AA in light and dark themes. Keyboard reach, focus,
  and contrast are checked by hand on the main pages.
- **FR-025**: File downloads MUST arrive with the correct file name and type in every supported
  browser.
- **FR-026**: Long or unusual values, such as long names, large amounts, or text without spaces, MUST
  wrap or truncate without breaking the layout.

**Lasting protection**

- **FR-027**: Automatic checks MUST fail when a page or endpoint has no access rule. They MUST also
  fail when a database function is callable without a caller check, and when any page scrolls
  sideways at 360 px.
- **FR-028**: Dependencies MUST be checked once before release for known high or critical
  vulnerabilities. A recurring automatic check is not required.
- **FR-029**: Role changes and approvals MUST appear in the audit trail. Failed sign-ins are not
  recorded.

### Key Entities

- **Finding**: One gap in the findings list. It records what was found, its severity, its status
  (fixed or deferred), and the reason for any deferral.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every page, endpoint, and database function is reviewed against the access rules in
  FR-002. Each gap found appears in the findings list.
- **SC-002**: Zero open critical or high findings at release. Every medium finding is either fixed or
  has a written deferral reason.
- **SC-003**: When every role is tested directly against every page and endpoint, 0 responses break
  the access rules in FR-002.
- **SC-004**: 0 hand-crafted invalid, replayed, or cross-site write attempts change stored data.
- **SC-005**: 0 pages, dialogs, or overlays scroll sideways or hide a primary control at any width in
  the required widths in FR-020.
- **SC-006**: Every page's primary action completes successfully in Android Chrome and desktop
  Chrome. Best-effort browsers have 0 known blocking bugs on the main pages.
- **SC-007**: Each regression planted in the automatic checks (unguarded page, open database
  function, 360 px overflow) is caught on the first run.
- **SC-008**: An independent security-header check rates the deployed app "A" or better.
- **SC-009**: 0 known high or critical dependency vulnerabilities at release.

## Constitution Check

The spec is checked against constitution 1.1.0.

| Principle | How this spec complies |
|-----------|------------------------|
| I. Free-Tier Sustainability | It adds no paid service. Paid Supabase features (session time limits, leaked-password check) are replaced by free in-app equivalents (FR-019b, FR-019e). |
| II. Monolithic Simplicity | All protections live in the one app and its one database. No new services. |
| III. Data Integrity and Auditability | It strengthens integrity: no double-counted money (FR-013, FR-014), bounded amounts (FR-011), no hard deletes (FR-017), and audited role changes (FR-029). |
| IV. Mobile-First, Human-Centered Operations | Phone widths of 360 and 412 px are the primary test target (FR-020). Errors stay plain language (FR-019a). Acceptance includes a real-phone walkthrough. |
| V. Compliance Document Lifecycle | Document uploads get stricter content checks (FR-016). Expiry tracking is unchanged. |
| Workflow gates | Schema changes go only through a new migration with pgTAP coverage. No pushed migration is edited. |

## Assumptions

- The app is a family tool. One owner (the developer's mother) and at most a few staff use it. The
  sign-in page may still be reachable from the internet once deployed, so protections against
  outsiders (registration approval, password guessing, leaked keys) stay in scope. Effort is matched
  to this small, trusted user base.

- The roles are the ones that already exist: signed-out visitor, registered-but-unapproved user,
  staff, and owner. This feature adds no new roles.
- "Every device" means the devices the owner and staff actually use: Android phones with Chrome and
  a laptop or desktop with Chrome (FR-020, FR-021). Other browsers are best effort. Internet Explorer
  and browsers more than two major versions old are out of scope. They get a "not supported" message,
  not full support.
- Fixes stay within the free tier, as one app, and with no new paid or third-party security service.
  This follows constitution Principles I and II. Rate limiting and protections use what the current
  hosting and authentication providers already offer for free.
- An outside penetration test or formal certification is out of scope. The review is done by the
  project team with automated and manual checks.
- Any access-rule or database-function fix ships as a new database migration with its own database
  tests. Existing migrations are not edited.
- Visual design follows the existing design rules and tokens. Layout fixes do not redesign screens.
- Findings that would need a new business capability, as opposed to closing a gap, are logged and
  proposed as separate features rather than built here.
- The current mobile-first rules still apply, including the 360 px minimum width and plain-language
  errors. This feature checks and enforces them everywhere instead of adding new rules.
