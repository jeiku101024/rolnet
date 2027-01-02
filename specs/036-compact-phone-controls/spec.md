# Feature Specification: Compact Phone Controls

**Feature Branch**: `036-compact-phone-controls`

**Created**: 2027-01-02

**Status**: Draft

**Input**: User description: "Design enhancement for phones. Buttons are so large. Make the add buttons on all pages just an icon and extend the search bar. Filters should be smaller and user friendly and responsive. Those are so big. Give me your idea so it won't take much space on a phone screen."

## Overview

On a phone, the top of every list page (Units, Drivers, Expenses and the other list pages) spends most of the first screen on controls. The search box shares a row with a wide "Add …" button, and the date, Filters and Sort controls each take a full row. With no records the page is almost all controls, and with records the list starts below the fold.

The proposed design, in one line: **one slim toolbar row** — a wide search field plus compact icon buttons (Add, Filters, Date) — with everything else folded behind those icons into small, thumb-friendly sheets and chips.

Proposed phone layout (360 px wide):

```
[ 🔍 Search…………………………… ] [⚲ 2] [＋]
 ▸ Today ✕   Status: Active ✕            ← chips, only when a filter is on
 15 records · ₱700.00            Newest ▾ ← one slim line: count + sort
 ────────────────────────────────────────
 first record…
```

## Clarifications

### Session 2027-01-02

- Q: On a phone, should the Filters panel open as a bottom sheet or a drop-down panel under the toolbar? → A: Bottom sheet
- Q: Where do page extras such as "Show archived" and the availability preview go on a phone? → A: "Show archived" moves into the filter sheet and counts toward the badge; informational links (availability preview) stay as small text on the summary line

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Icon-only Add button with a wider search bar (Priority: P1)

A fleet owner opens any list page on a phone. The "Add unit / driver / expense / …" button is now a compact round or square icon button (a plus sign) at the end of the search row, and the search bar takes all remaining width, so it is clearly longer than today and its placeholder text is fully readable.

**Why this priority**: It is the most visible waste of space on every page, and the smallest change that gives the largest gain. Shipping only this already improves all list pages.

**Independent Test**: Open Units, Drivers and Expenses at 360 px. The Add control shows only a plus icon, stays at least 44 px tall and wide, is announced by screen readers as "Add unit" (etc.), and the search field's width grows by at least the width the text label used to take.

**Acceptance Scenarios**:

1. **Given** a list page at phone width, **When** the page loads, **Then** the Add action appears as an icon-only button beside the search field and the search placeholder (e.g. "Search") is fully visible, not cut off.
2. **Given** the icon-only Add button, **When** the user taps it, **Then** it opens the same add form as the labelled button did.
3. **Given** a user who uses a screen reader or long-press/hover, **When** they focus the icon button, **Then** they hear/see its full name (e.g. "Add expense").
4. **Given** a list that is empty, **When** the empty state shows, **Then** its call-to-action button is also compact (icon with short text allowed) and the page does not show two large Add buttons at once.
5. **Given** a tablet or desktop width, **When** the page loads, **Then** the Add button keeps its text label, since there is room.

---

### User Story 2 - Compact, friendly filters (Priority: P1)

The user narrows a list by date and by other fields (status, category, unit…). Instead of tall full-width buttons and an inline panel that pushes the list far down, a single Filters icon button (with a badge showing how many filters are on) opens one compact panel. The panel holds the date choice and all other filter fields together, in small controls with a visible "Apply" and "Reset". Filters that are on show as small removable chips under the toolbar.

**Why this priority**: The filter area is the second biggest space cost and the user said it is the one that is "so big" and must be "user friendly and responsive".

**Independent Test**: At 360 px, open the filter panel on Expenses and on Units. Every control in it is smaller than today's but still tappable; the panel fits on the screen without the page having to scroll sideways; choose values, apply, and see small chips and the list updated.

**Acceptance Scenarios**:

1. **Given** a list with no filters on, **When** the page loads, **Then** the toolbar shows a single Filters icon with no badge, and no filter panel is taking up space.
2. **Given** the user taps the Filters icon, **When** the bottom sheet slides up from the bottom of the screen, **Then** it shows the date choice (as a compact segmented or wrap-around set of small options: Any, Today, Yesterday, This week, This month, Custom) and the list's other filters together, with small "Reset" and "Apply" buttons.
3. **Given** the user picks "Custom", **When** the date fields show, **Then** From and To appear side by side and fit in 360 px.
4. **Given** filters are applied, **When** the panel closes, **Then** the Filters icon shows a count badge, each active filter shows as a small removable chip, and a "Clear all" appears only when something is on.
5. **Given** the panel is open, **When** the user taps outside it, presses Back, or taps Cancel/close, **Then** it closes without applying unsaved changes.
6. **Given** a tablet or desktop width, **When** the page loads, **Then** the filter controls may show inline with labels as today, in a tidier, smaller size.

---

### User Story 3 - One slim summary line for count and sort (Priority: P2)

Below the toolbar, the record count (and total when the page shows one, like Expenses) and the Sort choice share one slim line instead of taking separate rows. Sort becomes a small control that opens its options. "Show archived" moves into the filter sheet, and informational links such as the Drivers "Available for assignment" preview stay on that same line as small text.

**Why this priority**: It recovers the remaining rows of vertical space, but the page is usable without it.

**Independent Test**: At 360 px with records loaded, the first record row is visible without scrolling on Units, Drivers and Expenses; count and sort sit on one line.

**Acceptance Scenarios**:

1. **Given** a list page at phone width, **When** it loads, **Then** the record count and the sort control appear on the same line.
2. **Given** the user changes sort, **When** they pick an option, **Then** the list re-orders as it does today.
3. **Given** a page with extra options (Show archived, availability preview), **When** it loads on a phone, **Then** those options do not add extra full rows above the list.

---

### User Story 4 - Same compact pattern on every list page (Priority: P2)

All pages with a search-and-add toolbar (Units, Drivers, Expenses, Remittances, Documents, Sinking fund lists and any others) use the same toolbar, so the user learns it once.

**Why this priority**: Consistency is what makes icon-only buttons understandable; without it the app would feel half-finished.

**Independent Test**: Visit every list page at 360 px and confirm the toolbar, chips and summary line follow the same pattern.

**Acceptance Scenarios**:

1. **Given** any list page with an Add action, **When** viewed on a phone, **Then** the Add action is an icon-only button in the same position.
2. **Given** a page with no filters (search and Add only), **When** viewed on a phone, **Then** the toolbar shows just the wide search field and the Add icon, with no empty Filters button.
3. **Given** the page report/export button on Expenses, **When** viewed on a phone, **Then** it moves into a small "more" (⋯) menu rather than staying a separate large button, and the toolbar keeps search, Filters and Add, plus the ⋯ menu on pages that have secondary actions.

---

### Edge Cases

- Very narrow phones (320 px): toolbar icons must not wrap below the search field or overlap it; the search field shrinks first, never below a usable width.
- Landscape phone (feature 027 layout): the compact toolbar still works and is not stretched.
- Several Add-type actions on one page (e.g. Add plus Export): they must not crowd the search field; extra actions (such as export) go behind a single "more" (⋯) icon, which appears only on pages that have such actions.
- Many active filters: chips stay on one line and scroll sideways, so the toolbar never grows taller.
- A filter is active from a saved link or earlier visit: the badge and chips show it on load.
- Dark mode: icon buttons, badges and chips keep their contrast and a visible focus ring.
- Touch accuracy: icons keep a tappable area of at least 44 × 44 px even when the drawn icon is small, and neighbouring icons stay at least 8 px apart.
- Users who previously relied on the text label: the icon must be recognisable (plus sign) and named for assistive tech; it shows a tooltip on hover/long-press where available.
- Reduced-motion preference: opening and closing the filter panel must not rely on animation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: On phone-width screens, every "Add …" action on a list page MUST be shown as an icon-only button, placed at the end of the search row.
- **FR-002**: Every icon-only button MUST have an accessible name that states the full action (e.g. "Add driver") and MUST keep a touch area of at least 44 × 44 px.
- **FR-003**: The search field MUST take all horizontal space left after the icon buttons, so it is no narrower than today even though Filters now shares its row, and its placeholder MUST be fully readable at 360 px.
- **FR-004**: The search field, Add icon and Filters icon MUST fit on one row at widths from 320 px upward without wrapping or overlap.
- **FR-005**: On phone-width screens, date and all other filters MUST live behind one Filters control that shows a count badge of active filters.
- **FR-006**: On phone-width screens the filter panel MUST open as a bottom sheet that slides up over the page (the list stays in place underneath, not pushed down), and it MUST contain the date choice and the page's other filters, use smaller controls than today's, fit the phone screen width without sideways scrolling, and offer "Apply" and "Reset" actions.
- **FR-007**: The filter panel MUST be dismissible without applying (tap outside, close button, Back) and MUST keep the user's place in the list.
- **FR-008**: Active filters MUST show as small removable chips below the toolbar, and a "Clear all" MUST appear only while at least one filter is on.
- **FR-009**: The custom date range fields (From, To) MUST sit side by side and fit at 360 px.
- **FR-010**: The record count (with the total where the page shows one) and the Sort control MUST share one line on phone-width screens.
- **FR-011**: Page-specific extras MUST NOT add a full extra row of large controls above the list. "Show archived" MUST move into the filter sheet and count toward the Filters badge (and show as a chip when on); informational links such as the Drivers availability preview MUST stay on the summary line as small text; view switches (e.g. Units List/Daily assignment) MUST be compact.
- **FR-012**: Empty-state calls to action MUST be a compact button (icon with short label) and MUST NOT be a large button.
- **FR-013**: The same toolbar pattern MUST apply to every list page that has search, Add or filters, and pages without filters MUST NOT show an empty Filters control.
- **FR-014**: On tablet and desktop widths the Add button MUST keep its text label and the layout MUST remain tidy and at least as compact as today.
- **FR-015**: All changed controls MUST work in light and dark mode, with visible keyboard focus, and use the app's existing colours, sizes and component styles.
- **FR-016**: Existing behaviour MUST NOT change: the same records, filters, sort orders, search results, add forms, and links between pages work exactly as before; this feature changes presentation only.
- **FR-017**: Secondary actions such as the Expenses report export MUST be reachable from a "more" (⋯) menu on phone-width screens, with an accessible name and a 44 × 44 px tap area; pages without secondary actions MUST NOT show the menu.

### Key Entities

This feature changes presentation only; it creates no new stored data.

- **List toolbar**: the row of search, Filters and Add controls at the top of a list page.
- **Active filter chip**: a small removable label for one filter that is currently on.
- **Summary line**: the single line with record count (and total) and sort.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a 360 × 640 px phone screen, the height taken by controls above the first record drops by at least 40% on Units, Drivers and Expenses compared with today.
- **SC-002**: With at least one record, the first record row is visible without scrolling on Units, Drivers and Expenses at 360 × 640 px, with no filter on.
- **SC-003**: At 360 px the search field is no narrower than today on every list page with an Add action, even though the Filters icon now shares its row, and its placeholder is fully readable.
- **SC-004**: A user can find, apply and clear a filter in under 15 seconds on first try, and 9 in 10 test users find where "Add" went without help.
- **SC-005**: Every icon-only and compact control passes a 44 × 44 px tap-target check and has a spoken name; no list page shows sideways scrolling at 320 px.
- **SC-006**: Results of every existing search, filter and sort combination are identical before and after the change.

## Assumptions

- "Phone" means screens narrower than the current tablet breakpoint (about 640 px); wider screens keep text labels and inline filters.
- The plus sign is the standard Add icon; it is not replaced with custom artwork.
- "All pages" means every list page that has a search-and-Add toolbar; forms, dialogs and the dashboard are out of scope except where an empty-state button appears in a list.
- On phones the filter panel is a bottom sheet; on tablet and desktop it may stay an inline panel.
- Filter options, sort options and search behaviour stay exactly as defined by existing features; only their layout changes.
- Desktop and tablet layouts receive only incidental tidying (smaller filter buttons), not a redesign.
- The existing design rules (tokens, shadcn components, no new UI libraries) apply, as does the 360 px minimum width.
