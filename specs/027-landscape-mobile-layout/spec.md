# Feature Specification: Landscape Layout on Mobile Devices

**Feature Branch**: `027-landscape-mobile-layout`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Let's make our web app more responsive when in Landscape mode on mobile devices"

## Problem Summary

When a phone is turned sideways, the screen is wide but very short (roughly 360–440 px tall).
The app currently treats that wide screen like a desktop: it shows the full side menu and a tall
header, which together eat a large share of the little height available. On the Units daily view
at a 956 × 440 landscape phone, only about one and a half rows of the page are visible, the
driver dropdown list runs past the bottom of the screen, and the owner has to scroll constantly
to do a simple task. This feature makes every screen comfortable and fully usable when a phone
is held sideways.

## Clarifications

### Session 2026-12-05

- Q: In landscape on a phone, how should the main navigation appear? → A: A slim icon-only side rail, always visible. Labels show on tap or long-press, and the rail expands to full labels on demand.
- Q: Which screens get the compact landscape layout? → A: Any screen 500 px tall or less, regardless of device or width. Tablets and normal desktop windows are unaffected.
- Q: In the compact landscape layout, how should the top header behave while scrolling? → A: A thin header that hides when scrolling down and reappears when scrolling up.
- Q: Should forms and dialogs use two columns in landscape? → A: Yes. Short related fields sit in two columns on all forms and dialogs; long fields (notes, descriptions) span the full width.
- Q: How many card columns should landscape phones show? → A: Two columns from 740 px and three columns from about 900 px.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse and work through the app in landscape (Priority: P1)

An owner or staff member holds their phone sideways (for example while it rests on a tricycle
dashboard or a counter) and moves between Dashboard, Units, Drivers, Remittances and the other
sections. Navigation and the page header take as little vertical room as possible so most of the
screen shows actual content.

**Why this priority**: Navigation and header chrome appear on every screen. Fixing how much
height they consume improves every page at once and is the biggest part of the problem.

**Independent Test**: Open the app on a landscape phone (about 844 × 390, 956 × 440 and
740 × 360). Open each main section from the navigation. Confirm the content area shows noticeably
more of the page than today and that every navigation item is reachable.

**Acceptance Scenarios**:

1. **Given** a phone in landscape, **When** any page is opened, **Then** the header takes no
   more than about 10 % of the screen height (and none once scrolled down) and the navigation takes
   no vertical space, leaving the rest for content.
2. **Given** a phone in landscape, **When** the user wants to go to another section, **Then** every
   navigation item (including Logout and the signed-in user's name/role) can be reached without the
   menu itself being cut off or unreachable.
3. **Given** a phone in landscape, **When** the user scrolls down a long page, **Then** the header
   slides out of view, and **When** the user scrolls up, **Then** it reappears.
4. **Given** a phone is rotated between portrait and landscape while a page is open, **When** the
   rotation completes, **Then** the layout adjusts at once, the page stays on the same screen, and
   no entered form data is lost.

---

### User Story 2 - Complete daily tasks with forms and pickers in landscape (Priority: P1)

A user records a remittance, assigns a driver to a unit, adds an expense or edits a record while
the phone is sideways. Forms, dialogs, sheets, dropdown lists and the on-screen keyboard work
without hiding the field being edited or the buttons needed to save.

**Why this priority**: Daily data entry is the main reason the app is used, and the on-screen
keyboard takes about half of an already short landscape screen. If a form cannot be completed
sideways, landscape is effectively broken.

**Independent Test**: In landscape on a phone, assign a driver on Units daily, record a
remittance and a payment, add an expense, and edit a driver. Confirm each task can be finished
without rotating back to portrait.

**Acceptance Scenarios**:

1. **Given** a dialog or sheet is opened in landscape, **When** its content is taller than the
   screen, **Then** the content scrolls inside the dialog and the title and the Save/Cancel
   actions can always be reached.
2. **Given** the on-screen keyboard is open in landscape, **When** the user taps a field near the
   bottom of a form, **Then** the field stays visible above the keyboard.
3. **Given** a driver or option list with many entries (for example the 19-driver assignment list),
   **When** it is opened in landscape, **Then** the list fits within the visible screen and scrolls
   internally rather than running off the bottom.
4. **Given** a form or dialog in landscape, **When** it opens, **Then** short related fields sit side
   by side and long fields span the full width, so fewer scrolls are needed, while labels and tap
   targets stay clear and easy to hit.

---

### User Story 3 - Read lists, cards, tables and dashboards efficiently in landscape (Priority: P2)

A user scans the unit cards, remittance cards, driver list, dashboard figures, documents and
reports in landscape and sees more items at once by using the extra width, instead of one tall
stack of single cards.

**Why this priority**: The extra width is the main benefit of landscape. It improves speed of
scanning but is secondary to being able to navigate and enter data.

**Independent Test**: In landscape on a phone, open Dashboard, Units daily, Remittances daily,
Drivers, Documents, Expenses and Reports. Confirm that more than one column of cards or summary
figures is shown where the width allows and that nothing scrolls sideways.

**Acceptance Scenarios**:

1. **Given** a card-based page (for example Units daily or Remittances daily) in landscape,
   **When** the page opens, **Then** cards are arranged in as many columns as fit comfortably: two
   on screens 740 px wide and up and three from about 900 px.
2. **Given** a wide table or list in landscape, **When** it does not fit the width, **Then** it
   remains readable (scrolls within its own area or reflows) and the page itself never scrolls
   sideways.
3. **Given** the Dashboard in landscape, **When** it opens, **Then** summary figures sit in a
   compact multi-column grid so the key numbers are visible without scrolling far.

---

### User Story 4 - Sign in and handle short screens on auth and standalone pages (Priority: P3)

A user opens the login, registration, password-reset and other standalone screens sideways. The
content is centered or arranged so the form and its submit button are reachable even when the
keyboard is up.

**Why this priority**: These screens are used briefly and rarely, but a locked-out user who can
only sign in by rotating the phone is a real annoyance.

**Independent Test**: In landscape on a phone, open the login page, focus the email field so the
keyboard appears, and sign in without rotating.

**Acceptance Scenarios**:

1. **Given** the login page in landscape, **When** the keyboard is open, **Then** the user can see
   the field they are typing in and reach the submit button by scrolling.
2. **Given** any standalone page, **When** shown in landscape, **Then** the brand logo and
   decorative spacing shrink so they do not push the form off the screen.

---

### Edge Cases

- Phones with a notch, rounded corners or a camera cutout in landscape: content, the side menu
  and the primary buttons must not be hidden behind the cutout or the system gesture bar.
- Very short landscape screens (about 320–360 px tall) and the keyboard open at the same time:
  the user must still be able to reach the field and the Save action by scrolling.
- Small foldables and tablets held in landscape: the layout should behave sensibly and not
  regress; tablet-sized screens keep the current desktop-style layout.
- Landscape on a phone with browser address bars showing or hidden (screen height changes while
  scrolling): layout must not jump or leave blank bands.
- Rotating during an in-progress action (for example a pending save): the action still completes
  and the result is shown.
- Phone-sized landscape widths above the current tablet breakpoint (for example 956 px wide):
  these must be treated as short, phone-sized screens, not as desktops.
- Demo mode and loading skeletons must also follow the landscape layout, so there is no
  layout jump when real content replaces the skeleton.

## Requirements *(mandatory)*

### Functional Requirements

**Navigation and page chrome**

- **FR-001**: The app MUST use a compact layout on any screen that is 500 px tall or less,
  regardless of device type or width (including widths above 768 px). Screens taller than 500 px
  keep the current layouts.
- **FR-002**: In the compact landscape layout, the navigation MUST take no vertical space and the
  header MUST take no more than about 10 % of the screen height.
- **FR-003**: In the compact landscape layout, the full-width side menu MUST be replaced by a slim
  icon-only side rail that is always visible. The rail MUST show each destination's label on tap or
  long-press and MUST be expandable to full labels on demand, so content has most of the width and
  height.
- **FR-004**: Every navigation destination, the signed-in user's name and role, the theme toggle
  and Logout MUST remain reachable in landscape, even if the list is taller than the screen
  (the menu scrolls rather than being cut off).
- **FR-005**: In the compact landscape layout the header MUST be thin (about 40 px), MUST hide when
  the user scrolls down and reappear when the user scrolls up, and MUST keep the date/time display
  and theme toggle reachable. Header elements MUST shrink, move or hide gracefully so they never wrap
  into several lines.
- **FR-006**: Rotating between portrait and landscape MUST update the layout immediately without
  a page reload, without losing the current page or any unsaved form entries.

**Forms, dialogs and pickers**

- **FR-007**: Dialogs, sheets and overlays MUST fit within the visible landscape screen height,
  scroll their own content when taller, and keep the title and the primary/secondary actions
  reachable.
- **FR-008**: The field being edited MUST remain visible when the on-screen keyboard is open in
  landscape.
- **FR-009**: The app's own dropdown lists and pickers (date pickers, menus and popovers) MUST be
  sized to the visible screen and scroll internally when long. Native selection lists (such as the
  driver select on Units daily) use the phone's own picker, which is already sized to the screen,
  and MUST remain selectable in landscape.
- **FR-010**: In the compact landscape layout, all forms and dialogs MUST place short related
  fields (for example amount, date, driver) in two columns, with long fields (notes, descriptions)
  spanning the full width. Tap targets MUST NOT shrink below the app's existing minimum touch size.
- **FR-011**: Sticky or floating bars (sticky headers, bottom action bars, toasts) MUST NOT cover
  more than a small fraction of the short landscape screen or hide the content or buttons beneath
  them.

**Content layout**

- **FR-012**: Card grids (Units daily, Remittances daily, drivers, documents, and similar) MUST use
  more columns in landscape when width allows, with two columns from 740 px wide and three columns from about 900 px wide.
- **FR-013**: Dashboard summary figures, charts and shortcuts MUST reflow into a compact
  multi-column arrangement in landscape.
- **FR-014**: Tables and wide lists MUST remain readable in landscape without causing sideways
  scrolling of the whole page.
- **FR-015**: Vertical spacing (page padding, section gaps, card padding, large headings) MUST
  reduce in short landscape screens so more content fits, while text stays readable and touch
  targets stay easy to hit.
- **FR-016**: Content, menus and primary buttons MUST respect device safe areas (notch, rounded
  corners, gesture bar) in landscape.

**Standalone and quality**

- **FR-017**: Login, registration and other standalone screens (forbidden, error and not-found) MUST be usable in
  landscape with the keyboard open.
- **FR-018**: Loading skeletons and demo mode MUST follow the same landscape layout as the loaded
  screens.
- **FR-019**: Existing portrait phone (360 px wide) and desktop layouts MUST NOT change or regress;
  landscape improvements apply only to screens 500 px tall or less.
- **FR-020**: The app's existing look (colors, fonts, tokens, light/dark themes) and the existing
  touch target size MUST be preserved in landscape.
- **FR-021**: Automatic layout checks MUST cover landscape phone sizes so that a screen that
  scrolls sideways, hides its actions or overflows its dialogs is caught before release.

### Key Entities

This feature changes layout and presentation only. It adds no new data, records, or permissions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a 956 × 440 and an 844 × 390 landscape phone, at least 70 % of the screen height
  shows page content (not menu or header) on every main page, measured with the header scrolled
  away or at its thin height.
- **SC-002**: Every main page, dialog and sheet can be used at 740 × 360, 844 × 390, 915 × 412 and
  956 × 440 with no sideways page scroll, and with every primary action reachable without
  rotating the phone.
- **SC-003**: An owner can complete the five daily tasks (assign a driver, record a remittance,
  record a payment, add an expense, sign in) entirely in landscape, first try, in about the same
  time as in portrait.
- **SC-004**: On a real phone in landscape, the driver select on Units daily opens, shows its
  options inside the visible screen, and every driver can be selected; the app's own date pickers
  and menus fit within the visible screen.
- **SC-005**: Card pages show two columns at 740 px landscape width and three from about 900 px, so about
  at least twice as many units/remittances are visible without scrolling as in portrait.
- **SC-006**: Zero visual or functional regressions at 360 px portrait and at desktop widths,
  confirmed by the existing automatic layout checks passing.
- **SC-007**: A real-phone walkthrough in landscape, using the same plain-language usability check
  as portrait, finds no screen that needs rotating back to finish a task.

## Assumptions

- "Mobile devices" means phones, the primary target of the app. Landscape is identified by screen
  height (500 px or less), not by width, because modern phones are wider than the current tablet
  breakpoint when turned sideways. Tablets are taller than 500 px and keep the current layout; a
  short desktop browser window also gets the compact layout.
- The test sizes for landscape are 740 × 360, 844 × 390, 915 × 412 and 956 × 440. Portrait 360 px
  remains the minimum supported width.
- Both light and dark themes, demo mode and signed-in roles (owner, staff) are in scope.
- No new screens, features, data or database changes are needed; this is a presentation-only change.
- The existing design rules (`DESIGN.md`), tokens and component library are reused. No new UI
  libraries are added.
- Locking the screen orientation is out of scope. The app adapts to whatever orientation the user
  chooses.
- This builds on the responsive work in spec 026 (which required that pages work when a phone is
  rotated) and goes further by optimizing the landscape layout rather than only preventing
  breakage.
