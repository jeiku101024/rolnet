# Feature Specification: Page Skeleton Loading

**Feature Branch**: `025-page-skeleton-loading`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "All Pages enhancement. inspect all elements in each page then if the user is clicking and redirected to that page, instead of just plain 'Loading', let's use skeleton loading. do this for all pages."

## Clarifications

### Session 2026-11-30

- Q: Should lists show skeleton rows when filters, search, paging or month change on the current page, or only on page-to-page navigation? → A: Page-to-page navigation only; in-page filter/search/paging behaviour is unchanged.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Skeleton placeholders on the main list and overview pages (Priority: P1)

An owner or staff member taps a sidebar or bottom-nav link to Dashboard, Units, Drivers, Remittances, Expenses, Documents, Sinking fund, Audit or Staff. Today the screen shows only the words "Loading…" until the records arrive. Instead, the page immediately shows a placeholder that mirrors the real page: the page header, the toolbar/search/filter row, and grey placeholder rows, cards or stat tiles in the same positions the real content will take.

**Why this priority**: These are the pages used all day, every day, mostly on phones over mobile data; they carry the most "Loading…" exposure.

**Independent Test**: Open each page from the navigation with the network throttled; the skeleton appears at once, resembles the final layout, and is replaced by the real content without the layout jumping.

**Acceptance Scenarios**:

1. **Given** a signed-in user on any page, **When** they navigate to a list page (Units, Drivers, Remittances, Expenses, Documents, Audit, Staff, Sinking fund), **Then** a skeleton with the page header, toolbar and several placeholder rows/cards is shown until the data arrives, and no plain "Loading…" text appears.
2. **Given** a signed-in owner, **When** they navigate to the Dashboard, **Then** the skeleton shows the four dashboard bands (Needs attention, Fleet status, This month, Recent activity) with placeholder stat tiles, panels and chart areas.
3. **Given** the real content has loaded, **When** it replaces the skeleton, **Then** headings and the major blocks do not shift position noticeably.

---

### User Story 2 - Skeletons on detail and nested pages (Priority: P2)

A user opens a single record: a unit, driver, remittance, document, a unit's maintenance history, or a sinking-fund participant. The skeleton mirrors that detail layout: title block, summary/identity card, and the section cards or tables below it.

**Why this priority**: Detail pages have a very different shape from lists; a generic list skeleton would look wrong and cause visible layout jumps.

**Independent Test**: Open each detail route from its list; the skeleton shape matches that page's own structure.

**Acceptance Scenarios**:

1. **Given** a list page, **When** the user opens a record, **Then** a detail-shaped skeleton (header with back link, summary card, section blocks) appears immediately.
2. **Given** the sinking-fund participant page, **When** it loads, **Then** its skeleton shows the back link, name block, four-figure summary and history table placeholders.

---

### User Story 3 - No plain "Loading…" on sign-in, register and access-denied screens (Priority: P3)

The sign-in and register screens already show their card from the shared auth layout, so they must not add a second placeholder or the words "Loading…" underneath it. The "Forbidden" screen shows a compact skeleton of its message card (heading and button) instead of "Loading…".

**Why this priority**: Brief and lower-traffic, but the request covers all pages and the plain text should not remain anywhere.

**Independent Test**: Load /login, /register and /forbidden under throttling; a card-shaped skeleton shows.

**Acceptance Scenarios**:

1. **Given** a signed-out visitor, **When** they open sign-in or register, **Then** only the auth card is shown; no "Loading…" text and no duplicate placeholder appears.
2. **Given** a user without access, **When** the forbidden screen is loading, **Then** a compact message-card skeleton appears.

---

### Edge Cases

- Reduced-motion preference: placeholders stay visible but do not pulse or shimmer.
- Dark/light themes and a 360 px phone viewport: skeletons use existing theme colors and never cause horizontal scrolling.
- Very fast loads: the skeleton must not flash disruptively or block input; the real page can replace it at any moment.
- Data resolves to empty (no rows): the real empty state replaces the skeleton normally.
- The Dashboard's existing in-page placeholder and a route-level one must not both appear stacked.
- Screen readers: the loading state is announced as busy once, not as many meaningless placeholder items.
- Pages whose content depends on role (owner vs staff) show a skeleton that fits the page, not role-specific content the user cannot see.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every page reached by in-app navigation MUST show a skeleton placeholder while its content loads; the plain "Loading…" text MUST NOT appear on any page.
- **FR-002**: Each page's skeleton MUST mirror the structure of that page (header, toolbar/filters, summary tiles, cards, table rows or form fields as applicable), based on an inspection of the elements on each page.
- **FR-003**: Routes that only redirect (Maintenance, a unit's Maintenance, Document detail, and the root `/`) have no screen of their own and need no skeleton; every route that renders a screen MUST have one.
- **FR-004**: The Dashboard MUST use a single skeleton covering all four bands, consistent whether it shows at route level or inside the page.
- **FR-005**: The page title/header, where it is known without data, SHOULD be shown as real text rather than a placeholder so users know where they landed.
- **FR-006**: Skeletons MUST be purely visual: not focusable, no interactive controls, hidden from assistive tech except one single "loading" announcement.
- **FR-007**: Skeletons MUST work at a 360 px viewport, in light and dark themes, using existing design tokens, and respect reduced-motion preferences.
- **FR-008**: Skeleton blocks MUST be built from a small shared set of building blocks (text line, block, card, table row, stat tile) so every page looks consistent.
- **FR-009**: Replacing a skeleton with real content MUST NOT cause the major layout blocks to jump.
- **FR-010**: Form-submit and button pending states (e.g. save buttons) are out of scope and unchanged.
- **FR-011**: Skeletons appear only when the user navigates to a page; changing a filter, search, page number or month on the page already open MUST keep today's behaviour (no skeleton rows).

### Key Entities

- **Page skeleton**: A placeholder layout tied to one page or page type; has no data of its own.
- **Skeleton building block**: A reusable placeholder piece (line, block, card, row, tile) shared across all page skeletons.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of app pages (every route, including detail and auth pages) show a skeleton instead of the text "Loading…" when opened under a throttled connection.
- **SC-002**: A skeleton is visible within 100 ms of tapping a navigation link on a throttled connection.
- **SC-003**: When content replaces a skeleton, headings and major blocks shift by no more than a barely noticeable amount (no visible jump) on the eight busiest pages.
- **SC-004**: No horizontal scrolling and no overlapping at 360 px width on any skeleton.
- **SC-005**: With reduced motion on, no skeleton animates.

## Assumptions

- Applies to every route currently in the app: Dashboard, Units (+detail), Drivers (+detail), Remittances (+detail), Expenses, Maintenance (+per unit), Documents (+detail), Sinking fund (+participant), Audit, Staff settings, Login, Register, Forbidden, and the root redirect.
- Maintenance, per-unit Maintenance, Document detail and `/` only redirect elsewhere, so they have no screen to skeleton; the generic fallback for the redirecting `/` is a minimal skeleton.
- Before the session resolves, the app shows a blank canvas with no navigation; that earlier moment is unchanged.
- Existing visual tokens and the current subtle pulse style of the Dashboard placeholder are the look to extend; no new design language or animation library.
- Per-page skeletons are approximate, not pixel-exact, and static (no real data).
- Out of scope: changing what data is loaded, query performance tuning, in-page pending states for actions or for filter/search/paging changes (possible later feature), and error screens.
