---
description: "Task list for 027 Landscape Layout on Mobile Devices"
---

# Tasks: Landscape Layout on Mobile Devices

**Input**: Design documents from `specs/027-landscape-mobile-layout/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/layout-modes.md](contracts/layout-modes.md),
[quickstart.md](quickstart.md)

**Tests**: Included. FR-021 requires automatic landscape checks, and CLAUDE.md requires lint,
typecheck and tests to pass for a task to be done. No schema change, so no migration or pgTAP.

**Organization**: Grouped by user story from spec.md. Rule for every task: no hex colors, no
arbitrary sizes and no new dependencies in components (use tokens from `app/globals.css`); keep
360 px portrait and desktop layouts unchanged (FR-019); keep `--space-touch` touch targets (FR-020).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 navigation and header, US2 forms and dialogs, US3 lists and dashboard, US4 auth pages
- Commands run through `corepack pnpm`

## Phase 1: Setup

- [x] T000 Commit the uncommitted header-clock work (`components/navigation/header-clock.tsx`, `tests/unit/header-clock.test.tsx`, the `app-shell.tsx` change) as its own commit on this branch before any 027 edits, and note in the PR that 026 commits are included unless 026 merges first
- [x] T001 Re-read `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-viewport.md` (AGENTS.md rule) and note the exact keys for `viewportFit` and `interactiveWidget` before editing `app/layout.tsx`
- [x] T002 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test` on the branch and record the baseline pass state in a scratch note (not committed) so regressions are attributable

---

## Phase 2: Foundational (blocks all user stories)

**Purpose**: the single "compact height" switch, tokens, hooks, viewport and the landscape test project.

- [x] T003 Add `@custom-variant short (@media (max-height: 31.25rem));` next to the existing `dark` variant in `app/globals.css` (500 px, FR-001). Every other `max-height: 31.25rem` rule in this feature's CSS tasks (T011, T036, T044) MUST use `@variant short { ... }` so the threshold lives in one place
- [x] T004 Add tokens to `:root` in `app/globals.css`: `--rail-width: 4rem;` and `--shell-header-height-short: 2.5rem;`
- [x] T005 [P] Create `hooks/use-compact-height.ts`: export `COMPACT_HEIGHT_PX = 500` and `useCompactHeight()` using `useSyncExternalStore` over `matchMedia("(max-height: 500px)")`; server snapshot `false`
- [x] T006 [P] Create `hooks/use-hide-on-scroll.ts`: `useHideOnScroll(enabled: boolean)` returning `hidden` (true after scrolling down past 8 px of travel and beyond 40 px from top; false when scrolling up, at the top, or `enabled` is false); passive `scroll` listener on `window`; no state updates when the value is unchanged
- [x] T007 [P] Unit test `tests/unit/use-compact-height.test.ts`: mocks `matchMedia`; true at height 500, false at 501, updates on `change`, and asserts `COMPACT_HEIGHT_PX` equals the `31.25rem` value parsed from `app/globals.css`
- [x] T008 [P] Unit test `tests/unit/use-hide-on-scroll.test.ts`: hides on scroll down, shows on scroll up and at top, never hides when `enabled` is false
- [x] T009 Add `export const viewport` to `app/layout.tsx` with `viewportFit: "cover"` and `interactiveWidget: "resizes-content"` (keep any existing theme-color or width settings)
- [x] T010 Add safe-area padding to `app/globals.css`: `.layout-shell` and `.workspace` use `padding-inline: max(var(--space-page-x), env(safe-area-inset-left)) max(var(--space-page-x), env(safe-area-inset-right))` (FR-016)
- [x] T011 Under `@variant short` in `app/globals.css`, set `--space-page-x: 1rem`, `--space-section-y: 1.5rem`, `.workspace` block padding `var(--space-4)`, `.workspace-header` gap and bottom padding `var(--space-3)`, and `form.data-region` padding `var(--space-4)` (text sizes and `--space-touch` unchanged; FR-015)
- [x] T012 Add the `landscape` project to `playwright.config.ts`: four entries (740x360, 844x390, 915x412, 956x440; `hasTouch: true`, `isMobile: true`, based on `devices["iPhone 13"]`) that only run `tests/e2e/landscape-layout.spec.ts`; restrict the existing `mobile` project with `testIgnore` for that spec; add a `desktop` project (1280x800) that also runs only the new spec's desktop smoke test

**Checkpoint**: `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test` pass; nothing visible has changed yet.

---

## Phase 3: User Story 1 - Navigate in landscape (Priority: P1) MVP

**Goal**: slim icon rail instead of the wide sidebar, thin hide-on-scroll header, no lost state on rotation.

**Independent Test**: at 956x440 open `/units?view=daily`: rail visible, no 16 rem sidebar, header about 40 px and hides on scroll down; the expand button opens the full menu with name, role and Logout; content area is at least 70 % of the height (SC-001).

### Tests for US1

- [x] T013 [P] [US1] Unit test `tests/unit/navigation-rail.test.tsx`: renders one link per destination with `aria-label` equal to the label, marks the current page with `aria-current="page"`, the expand button is named "Open navigation" and calls the open handler
- [x] T014 [P] [US1] Create `tests/e2e/landscape-layout.spec.ts` with the shared helpers (reuse the `signIn` helper from `tests/e2e/app-navigation.spec.ts`, `noSidewaysScroll(page)`) and the US1 cases: rail visible and `aside[data-slot="sidebar"]` not visible; header height at most 10 % of viewport height; scroll down sets `header[data-slot="app-header"][data-hidden="true"]`, scroll up clears it; expand button shows Logout and the user's name; rotating (swap viewport 956x440 to 360x800 and back) keeps the same URL and a typed form value (FR-006)

### Implementation for US1

- [x] T015 [US1] Create `components/navigation/navigation-rail.tsx`: `<nav aria-label="Primary navigation" data-slot="navigation-rail">` of width `var(--rail-width)`, sticky `top-0 h-dvh`, `overflow-y-auto`, safe-area left padding; top: home link with `BrandLogo variant="mark"` and the expand button (`SidebarTrigger`-style, `aria-label="Open navigation"`); middle: one icon link per destination from `getNavigationGroups` (`touch-target`, active state `bg-brand-soft text-brand-dark`, `aria-label`, `aria-current`, Tooltip from `components/ui/tooltip.tsx` showing the label on hover and focus); bottom: `LogoutButton` as an icon-only variant
- [x] T016 [US1] Update `components/ui/sidebar.tsx`: use `useCompactHeight()`; when compact render `NavigationRail` plus the existing left `Sheet` (opened by `openMobile`) for the expanded menu; when not compact keep today's behaviour; add `short:hidden` to the desktop `<aside>` class and always render one `NavigationRail` (wrapper class `hidden short:flex`) when the layout is not phone-portrait, so a landscape phone never flashes the wide sidebar before hydration; the hook only decides between rail, Sheet and desktop aside and never mounts a second rail; close the Sheet when compact height turns off; `toggleSidebar` opens the Sheet when compact
- [x] T017 [US1] Update `components/navigation/app-sidebar.tsx`: in the expanded panel at `short`, shrink `SidebarHeader` (smaller logo, hide the "Fleet operations ledger" tagline, reduce padding) so name, role and Logout are reachable without the panel header taking half the height
- [x] T018 [US1] Update `components/navigation/app-shell.tsx`: header gets `data-slot="app-header"`, `data-hidden` from `useHideOnScroll(useCompactHeight())`; at `short` use `h-(--shell-header-height-short) min-h-0 py-0`, hide the mobile logo link and `SidebarTrigger`, keep `HeaderClock` (visible at `short`, `text-label`, single line, `truncate`) and `ThemeToggle`; apply `short:data-[hidden=true]:-translate-y-full` with the `--motion-enter` transition, and no transition under `prefers-reduced-motion`; keep the header visible while `:focus-within`
- [x] T019 [US1] Update `components/navigation/header-clock.tsx` only if needed so the clock text never wraps at `short` (single line, compact format at narrow widths); keep `tests/unit/header-clock.test.tsx` passing
- [x] T020 [US1] Set `SidebarInset` and the sidebar wrapper min height to `min-h-dvh` (not `min-h-screen`; identical on desktop, so FR-019 is unaffected) in `components/navigation/app-shell.tsx` and `components/ui/sidebar.tsx` so browser address-bar changes do not leave blank bands
- [x] T021 [US1] Update `components/navigation/public-nav.tsx` and the public header block in `app-shell.tsx` for `short`: header min height 2.5 rem and smaller mark so the signed-out header is also thin
- [x] T022a [US1] Add regression cases to `tests/e2e/landscape-layout.spec.ts` (FR-019, SC-006): at 1280x800 the desktop `aside[data-slot="sidebar"]` is visible and `nav[data-slot="navigation-rail"]` is not; at 360x800 the menu button opens the Sheet and no rail is shown
- [x] T022 [US1] Run `corepack pnpm lint`, `typecheck`, `test`, and `corepack pnpm exec playwright test --project=landscape --project=mobile tests/e2e/landscape-layout.spec.ts tests/e2e/app-navigation.spec.ts`; fix failures

**Checkpoint**: US1 works and is shippable on its own (shell only).

---

## Phase 4: User Story 2 - Forms, dialogs and pickers in landscape (Priority: P1)

**Goal**: every dialog, sheet, popover and form works with the keyboard open on a short screen; short fields in two columns.

**Independent Test**: at 844x390 assign a driver, record a remittance and payment, add an expense, edit a driver: each dialog fits, scrolls internally, Save is reachable, the focused field stays visible.

### Tests for US2

- [x] T023 [US2] Add US2 cases to `tests/e2e/landscape-layout.spec.ts`: open "Add expense", the remittance payment dialog and the driver dialog; assert the dialog bounding box is within the viewport height, its body scrolls (`scrollHeight > clientHeight` when tall), the Save button can be scrolled into view and clicked, short fields (`.field-grid`) render two across (compare `getBoundingClientRect().top` of the first two fields), and tap targets are at least 44 px high
- [x] T024 [US2] Add a Playwright case that emulates the on-screen keyboard by resizing the viewport to 740x180 while a tall dialog is open, focuses its last input, and asserts the input lies inside the viewport and the dialog's Save button can be scrolled into view (focus handler, T029). Playwright cannot open a real keyboard, so the real-phone keyboard check is in T054

### Implementation for US2

- [x] T025 [US2] Update `components/ui/dialog.tsx` `DialogContent`: keep the existing `max-h-svh` for normal screens and, at `short` only, apply a `.dialog-panel` class defined in `app/globals.css` (`max-height: calc(100dvh - 1rem)` inside `@variant short`; no arbitrary value in the component) so portrait and desktop are unchanged (FR-019); at `short` also use `max-w-2xl`, reduced padding, and make the title row sticky by default (keep the `fixedHeader` prop behaviour for desktop)
- [x] T026 [US2] Update `components/ui/sheet.tsx`: `h-dvh` instead of `h-full` where needed and `overflow-y-auto` on the panel so the expanded menu scrolls on short screens; keep the existing `min(20rem, ...)` width
- [x] T027 [P] [US2] Update `components/ui/popover.tsx` and `components/ui/dropdown-menu.tsx`: pass `collisionPadding` and set `max-h` to `var(--available-height)` with `overflow-y-auto` so date pickers and menus never run off a short screen (FR-009)
- [x] T028 [US2] Add `.field-grid` and `.field-wide` to `app/globals.css`: grid, `gap: var(--space-4)`, one column by default, two columns from `@media (min-width: 40rem)` (same as today's `sm`) and at `(max-height: 31.25rem)`; `.field-wide { grid-column: 1 / -1; }`
- [x] T029 [US2] Create `hooks/use-keep-focus-visible.ts` and use it inside `DialogContent` and `SheetContent`: on `focusin` of an input, select or textarea while compact height is true, `scrollIntoView({ block: "center" })` after one animation frame; no-op otherwise
- [x] T030 [P] [US2] Migrate existing field groups to `.field-grid` (add `.field-wide` to notes and description fields): `components/forms/document-form.tsx` (2 groups), `components/forms/mileage-form.tsx`, `components/forms/remittance-detail-forms.tsx`, `components/forms/report-export-form.tsx` (monthly group)
- [x] T031 [P] [US2] Apply `.field-grid` / `.field-wide` to the dialog forms that stack single-column fields: `components/expenses/expense-dialog.tsx`, `components/drivers/add-driver-dialog.tsx`, `components/drivers/absence-dialog.tsx`, `components/documents/upload-document-dialog.tsx`, `components/sinking-fund/dialogs/add-transaction-dialog.tsx`, `components/sinking-fund/dialogs/add-participant-dialog.tsx`
- [x] T032 [US2] Check `components/ui/toast.tsx` and `components/ui/save-feedback.tsx` at `short`: toasts at most about 3.5 rem tall, positioned so they do not cover the Save button or the rail (FR-011); adjust with `short:` utilities. Also grep `components/` and `app/` for `sticky` and `fixed bottom-` and check every hit at `short`; no bar may cover more than about 3.5 rem of height or hide content or a Save button (FR-011)
- [x] T033 [US2] Run `lint`, `typecheck`, `test`, and the `landscape` and `mobile` Playwright projects; fix failures (existing dialog specs such as `tests/e2e/ui-v2-popups.spec.ts` and `tests/e2e/documents-modals.spec.ts` must still pass)

**Checkpoint**: US1 and US2 together let an owner finish the daily tasks in landscape.

---

## Phase 5: User Story 3 - Lists, cards, tables, dashboard (Priority: P2)

**Goal**: use the extra width: 2 card columns from 740 px, 3 from 900 px; compact dashboard; no page-level sideways scroll.

**Independent Test**: at 956x440 Units daily shows 3 cards across, at 740x360 shows 2; Dashboard, Drivers, Documents, Expenses and Reports show no sideways scroll.

### Tests for US3

- [x] T034 [US3] Add US3 cases to `tests/e2e/landscape-layout.spec.ts`: count columns of `.board-grid` on `/units?view=daily` and `/remittances` (2 at 740, 3 at 956, 4 at 1280 desktop); loop every main route (the hrefs in `lib/navigation/items.ts`: `/dashboard`, `/units`, `/drivers`, `/remittances`, `/expenses`, `/sinking-fund`, `/documents`, `/audit`, `/settings/staff`, plus `/maintenance`; reports are downloads on those pages, not a separate page) at all four viewports asserting `noSidewaysScroll` (FR-021)
- [x] T035 [US3] Add a loading-state case: with network throttled, the skeleton at `/units?view=daily` has the same column count as the loaded page (FR-018)

### Implementation for US3

- [x] T036 [US3] Add `.board-grid` to `app/globals.css`: one column; `md` two; `desk` four; plus `@media (max-height: 31.25rem) and (min-width: 46.25rem)` two columns and `... and (min-width: 56.25rem)` three columns, but keep four at `desk` width; gap `var(--space-4)`
- [x] T037 [P] [US3] Replace `grid grid-cols-1 gap-4 md:grid-cols-2 desk:grid-cols-4` with `board-grid` in `components/remittances/daily-view.tsx`, `components/units/assignment-view.tsx` and `components/skeletons/board-skeletons.tsx`
- [x] T038 [P] [US3] Update `components/dashboard/fleet-stats.tsx` and other dashboard grids (`components/dashboard/fleet-status-panels.tsx`, `attention-panels.tsx`, `daily-trend-chart.tsx` container) so at `short` figures use 3 to 5 compact columns and the trend chart height is capped (about 12 rem via a token class) to avoid a chart taller than the screen
- [x] T039 [P] [US3] Review `components/ui/data-table.tsx`, `components/ui/local-table.tsx`, `components/ui/paged-list.tsx`, `components/ui/data-toolbar.tsx`, `components/ui/pagination.tsx`: tables scroll inside `.data-scroll`; toolbars wrap onto one or two rows at `short`; pagination controls stay on one line
- [x] T040 [P] [US3] Check the card pages that are not board grids (Drivers list, Documents tree, Expenses, Maintenance, Sinking fund views, Audit) at 740x360 and 956x440 and apply `short:` spacing or a multi-column list where one tall column wastes the width; keep the change inside the existing page components
- [x] T041 [US3] Run `lint`, `typecheck`, `test`, and the `landscape`, `mobile` and `desktop` Playwright projects; fix failures

**Checkpoint**: all main screens are efficient in landscape.

---

## Phase 6: User Story 4 - Auth and standalone pages (Priority: P3)

**Goal**: login, register and other standalone pages usable with the keyboard open.

**Independent Test**: at 844x390 open `/login`, focus email, type, press submit without rotating.

### Tests for US4

- [x] T042 [P] [US4] Add US4 cases to `tests/e2e/landscape-layout.spec.ts`: `/login` and `/register` at the four viewports: logo height at most 3.5 rem, the form's submit button reachable by scrolling, no sideways scroll, and after focusing the email field the field is inside `visualViewport`

### Implementation for US4

- [x] T043 [US4] Update `app/(auth)/layout.tsx`: replace `justify-center py-10 gap-6` with `short:justify-start short:py-4 short:gap-3`; logo class gets a `short` size
- [x] T044 [P] [US4] In `app/globals.css` add `@media (max-height: 31.25rem)` rules shrinking `.logo-full-auth` (`width: 7rem`) and `.logo-full-header`; add reduced padding for the auth cards in `components/auth/login-card.tsx` and `components/auth/register-card.tsx` using `short:` utilities
- [x] T045 [P] [US4] Make the animated background in `components/auth/auth-background.tsx` not affect layout height at `short` (stays `absolute`, no page scroll added); verify the sliding login/register track still works at 740 px wide
- [x] T046 [P] [US4] Check the other standalone pages at `short`: `app/forbidden`, the not-found and error screens and the pending-approval screen (there is no password-reset page); reduce vertical padding with `short:` utilities
- [x] T047 [US4] Run `lint`, `typecheck`, `test`, and the `landscape` and `mobile` Playwright projects (including `tests/e2e/ui-v2-auth.spec.ts`, `tests/e2e/auth-feedback.spec.ts`)

**Checkpoint**: every user story works independently.

---

## Phase 7: Polish and cross-cutting

- [x] T048 [P] Update `DESIGN.md`: add a "Compact height (landscape phones)" section covering the 500 px threshold, rail, header hide-on-scroll, spacing, `.board-grid`, `.field-grid`, and that a short desktop window also gets this mode; note the card-grid rule edit in the existing line about card columns
- [x] T049 [P] Update `docs/DEVELOPMENT.md` with the new `landscape` Playwright project, how to run it (`corepack pnpm exec playwright test --project=landscape`), and the `short` variant
- [x] T050 Dark theme and demo mode pass: view the rail, header, dialogs and board grid in dark theme at 844x390; confirm `tests/unit/dark-token-contrast.test.ts` still passes and no new color tokens were added
- [x] T051 Keyboard and accessibility pass: Tab order through rail then content, rail tooltips appear on focus, the expand button restores focus on close, `aria-current` correct, and reduced-motion removes header slide
- [x] T052 Full gate: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`, `corepack pnpm check`, `corepack pnpm build:vinext`; fix failures. `supabase test db` is not needed (no schema change)
- [x] T053 Walk `quickstart.md` in the :3000 dev server at the four landscape sizes plus 360x800 and 1280x800; record results in `specs/027-landscape-mobile-layout/checklists/requirements.md` notes
- [ ] T054 Real-phone acceptance (SC-007, SC-004, FR-008): complete assign driver (open the native driver select and pick a driver), record remittance, record payment, add expense and sign in in landscape without rotating, with the on-screen keyboard open in each form so the focused field and Save stay reachable; log any screen that needed rotation as a follow-up

---

## Dependencies and Execution Order

- **Phase 1 to Phase 2**: sequential. T003, T004 and T009 to T012 edit shared files (`globals.css`, `layout.tsx`, `playwright.config.ts`) so do them in order; T005 to T008 are parallel with each other.
- **Phase 2 blocks all stories.**
- **US1 (P1)** needs T003 to T006, T012. It is the MVP.
- **US2 (P1)** needs Phase 2 only; it can run in parallel with US1 if two people split files (US1 touches navigation and `sidebar.tsx`; US2 touches dialogs and forms). T029 uses `useCompactHeight` (T005).
- **US3 (P2)** needs Phase 2; T036 must precede T037. Independent of US1 and US2.
- **US4 (P3)** needs Phase 2; independent of the others.
- **Polish** needs all stories you intend to ship.
- All edits to `app/globals.css` (T003, T004, T010, T011, T028, T036, T044, and the `.dialog-panel` class in T025) should be done in one sitting per phase to avoid merge conflicts.

## Parallel Examples

- Phase 2: T005, T006, T007, T008 together.
- US1: T013 and T014 together; then T015 and T017 together before T016 and T018.
- US2: T027, T030, T031 together after T025 and T028.
- US3: T037, T038, T039, T040 together after T036.
- US4: T044, T045, T046 together after T043.

## Implementation Strategy

1. **MVP**: Phases 1 and 2, then US1. This alone fixes the main complaint (wasted height from the sidebar and header). Validate at 956x440.
2. Add US2 so daily data entry works with the keyboard; this completes the P1 value.
3. Add US3 for the efficiency gain, then US4.
4. Finish with Polish and the real-phone acceptance.

Commit per phase (conventional message, `feat(027): ...`) once lint, typecheck and tests pass.
