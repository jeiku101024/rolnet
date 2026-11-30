---

description: "Task list for Page Skeleton Loading"
---

# Tasks: Page Skeleton Loading

**Input**: Design documents from `/specs/025-page-skeleton-loading/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/skeleton-ui.md, quickstart.md

**Tests**: Included, as the plan specifies Vitest and Playwright coverage.

**Organization**: Grouped by user story. Every skeleton is static markup; there is no schema, migration or pgTAP work.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on unfinished tasks)
- **[Story]**: US1 = main list and overview pages, US2 = detail pages, US3 = auth, forbidden and root

## Rules that apply to every task

- Read the `loading.tsx` / Suspense section of `node_modules/next/dist/docs/` before coding (AGENTS.md).
- Tokens only: `bg-brand-soft`, `bg-surface`, existing spacing and size utilities; no hex colors, no arbitrary sizes, no new libraries (DESIGN.md wins).
- Placeholders are `aria-hidden`, use `animate-pulse motion-reduce:animate-none`, and contain no links, buttons, inputs or `tabindex`.
- Real text only for the static eyebrow and title copied from the page; descriptions and data-dependent titles are pulse bars.
- Must not overflow horizontally at 360 px.

---

## Phase 1: Setup

- [X] T001 Read `node_modules/next/dist/docs/` guidance on `loading.tsx` and Suspense, and re-read `DESIGN.md` Motion section, noting anything that changes the plan in `specs/025-page-skeleton-loading/research.md`
- [X] T002 Create `components/skeletons/` directory (no barrel file needed; routes import each composition directly)

---

## Phase 2: Foundational (blocks all user stories)

- [X] T003 Create `components/ui/skeleton.tsx` exporting `Skeleton` (pulsing block taking `className`), `SkeletonText` (line bar), `SkeletonStat` (bordered tile: label bar plus value bar), `SkeletonCard` (`Card` with children) and `SkeletonRows` (n stacked rows that never overflow at 360 px); every placeholder `aria-hidden="true"` with `animate-pulse motion-reduce:animate-none`
- [X] T004 Create `SkeletonPage` in `components/ui/skeleton.tsx` rendering `<section className="workspace" aria-busy="true">` with exactly one visually hidden `role="status"` text "Loading" and the children; accepts `eyebrow` and `title` and renders them via `PageHeader` with a pulse bar as description and an optional action placeholder
- [X] T005 [P] Create `tests/unit/skeletons.test.tsx` with helpers that render a skeleton and assert: no visible "Loading…" text, exactly one `role="status"`, `aria-busy` on the root, no `a`, `button`, `input`, `select`, `textarea` or `[tabindex]` inside, and every placeholder is `aria-hidden`; later tasks add one case per skeleton
- [X] T006 [P] Create `tests/e2e/page-skeletons.spec.ts` with a 360 px helper that delays RSC navigation responses by about 1.5 s (route interception), clicks a nav link, and asserts the skeleton is visible, the document has no horizontal overflow, and the real content replaces it; later tasks add one case per page

**Checkpoint**: primitives and test harness exist; `corepack pnpm typecheck` and the new unit test pass.

---

## Phase 3: User Story 1 - Skeletons on main list and overview pages (Priority: P1) MVP

**Goal**: No plain "Loading…" on Dashboard, Units, Drivers, Remittances, Expenses, Documents, Sinking fund, Audit or Staff; each skeleton mirrors its page.

**Independent Test**: With the network throttled at 360 px, open each of these nine pages from the nav; a page-shaped skeleton appears at once and is replaced without a visible jump.

### Skeleton compositions

- [X] T007 [P] [US1] Create `components/skeletons/list-skeletons.tsx` with `ToolbarSkeleton` (search bar `h-11`, button bars, count line, sort bar) and `TablePageSkeleton` (props: eyebrow, title, hasAction; renders `SkeletonPage`, a `Card` with toolbar, 10 stacked rows, pagination footer bar) matching the Units list, Drivers, Expenses, Staff and Sinking-fund table cards
- [X] T008 [P] [US1] Add `PagedListPageSkeleton` to `components/skeletons/list-skeletons.tsx` for Audit (`Card` with toolbar and 10 list rows, pagination footer)
- [X] T009 [P] [US1] Create `components/skeletons/board-skeletons.tsx` with `DailyBoardSkeleton` (segmented-toggle bar, date-control row, "x of y recorded" text bar, progress bar, card grid `grid-cols-1 gap-4 md:grid-cols-2 desk:grid-cols-4` of 8 cards each with name bar, big amount bar, input bar, two detail bars, button bar) for Remittances
- [X] T010 [P] [US1] Create `components/skeletons/dashboard-skeleton.tsx` with `DashboardSkeleton`: `PageHeader` with real eyebrow "Fleet overview" and title "Dashboard", then four bands with real headings "Needs attention", "Fleet status", "This month", "Recent activity" (same markup as `Band` in `app/(owner)/dashboard/page.tsx`) containing: 3 panel blocks, 2 panel blocks, 5 `SkeletonStat` tiles (`grid-cols-2 md:grid-cols-3 xl:grid-cols-5`) plus 2 chart blocks, 3 glimpse panel blocks
- [X] T011 [P] [US1] Create `components/skeletons/sinking-fund-skeletons.tsx` with `SinkingFundSkeleton`: eyebrow "Savings and loans", title "Sinking fund", segmented-toggle bar, 5 stat tiles (`grid-cols-2 lg:grid-cols-5`), then a `Card` with toolbar, count line, 10 rows and pagination bar
- [X] T012 [P] [US1] Create `components/skeletons/documents-skeleton.tsx` with `DocumentsSkeleton`: eyebrow "Records and compliance", title "Documents", action bars, then `grid gap-6 lg:grid-cols-20` with two bordered panes (col-span 11 and 9) each holding a title bar, count bar, search row and 5 folder or licence rows

### Route wiring

- [X] T013 [US1] Replace `app/(owner)/dashboard/loading.tsx` with a re-export of `DashboardSkeleton` and make `DashboardFallback` in `app/(owner)/dashboard/page.tsx` use the same `DashboardSkeleton` (delete the old inline fallback and the unused `bands` constant)
- [X] T014 [P] [US1] Point `app/(owner)/units/loading.tsx` at `TablePageSkeleton` (eyebrow "Fleet register", title "Units", action placeholder for the view toggle)
- [X] T015 [P] [US1] Point `app/(owner)/drivers/loading.tsx` at `TablePageSkeleton` (eyebrow "People and coverage", title "Drivers")
- [X] T016 [P] [US1] Point `app/(operations)/expenses/loading.tsx` at `TablePageSkeleton` (eyebrow "Costs and upkeep", title "Expenses")
- [X] T017 [P] [US1] Point `app/(owner)/settings/staff/loading.tsx` at `TablePageSkeleton` (eyebrow "Owner settings", title "Staff accounts")
- [X] T018 [P] [US1] Point `app/(owner)/audit/loading.tsx` at `PagedListPageSkeleton` (eyebrow "Accountability", title "Audit history")
- [X] T019 [P] [US1] Point `app/(operations)/remittances/loading.tsx` at `DailyBoardSkeleton` inside `SkeletonPage` (eyebrow "Daily income", title "Remittances")
- [X] T020 [P] [US1] Point `app/(operations)/sinking-fund/loading.tsx` at `SinkingFundSkeleton`
- [X] T021 [P] [US1] Point `app/(owner)/documents/loading.tsx` at `DocumentsSkeleton`

### Tests

- [X] T022 [P] [US1] Add unit cases in `tests/unit/skeletons.test.tsx` for the seven composition components, plus a check that each static eyebrow and title equals the matching entry in `lib/navigation/page-context.ts` where one exists
- [X] T023 [US1] (written; not run, needs demo mode or E2E_OWNER_* credentials) Add Playwright cases in `tests/e2e/page-skeletons.spec.ts` for the nine main pages (owner for all, staff for Units, Remittances, Expenses, Sinking fund): skeleton visible, no "Loading…" text, no horizontal overflow at 360 px, content replaces it

**Checkpoint**: US1 is shippable alone; the nine main pages no longer show "Loading…".

---

## Phase 4: User Story 2 - Skeletons on detail pages (Priority: P2)

**Goal**: Unit, driver, remittance and sinking-fund participant pages show a detail-shaped skeleton.

**Independent Test**: Open each detail page from its list under throttling; the skeleton mirrors that page's structure.

- [X] T024 [P] [US2] Create `components/skeletons/detail-skeletons.tsx` with `UnitDetailSkeleton`: back-link bar, eyebrow "Unit history", pulse title and description, status-select bar, then `grid gap-10` of sections (details grid, monthly allowance blocks, last-replaced list, mileage list, status history, assignment-history table rows, documents list)
- [X] T025 [P] [US2] Add `DriverDetailSkeleton` to `components/skeletons/detail-skeletons.tsx`: `workspace grid gap-6`, back-link bar, eyebrow "Driver profile", pulse name and contact bars, control bars, 4-tile summary strip (`grid-cols-2 lg:grid-cols-4`), details grid, tab strip of 5 bars and an 8-row panel
- [X] T026 [P] [US2] Add `RemittanceDetailSkeleton` to `components/skeletons/detail-skeletons.tsx`: eyebrow "Remittance detail", pulse title, back-link bar, `workspace-grid` with left column (5-item definition list `sm:grid-cols-2`, two form blocks) and right column ("Payment history" heading plus 4 rows)
- [X] T027 [P] [US2] Add `ParticipantDetailSkeleton` to `components/skeletons/detail-skeletons.tsx`: back-link bar, eyebrow "Participant", pulse name and tag bars, 4-figure strip (`grid-cols-2 md:grid-cols-4`), action button bars, loans block and history table with toolbar and 10 rows
- [X] T028 [P] [US2] Point `app/(owner)/units/[id]/loading.tsx` at `UnitDetailSkeleton`
- [X] T029 [P] [US2] Point `app/(owner)/drivers/[id]/loading.tsx` at `DriverDetailSkeleton`
- [X] T030 [P] [US2] Point `app/(operations)/remittances/[id]/loading.tsx` at `RemittanceDetailSkeleton`
- [X] T031 [P] [US2] Point `app/(operations)/sinking-fund/participants/[id]/loading.tsx` at `ParticipantDetailSkeleton`
- [X] T032 [P] [US2] Add unit cases in `tests/unit/skeletons.test.tsx` for the four detail skeletons
- [ ] T033 [US2] Add Playwright cases in `tests/e2e/page-skeletons.spec.ts` that open a unit, a driver, a remittance and a participant from their lists at 360 px and assert skeleton, no overflow, then content

**Checkpoint**: US1 and US2 both work independently.

---

## Phase 5: User Story 3 - No plain "Loading…" on auth, forbidden and root (Priority: P3)

**Goal**: Login and register show only the auth card; Forbidden and the root fallback show a skeleton.

**Independent Test**: Load `/login`, `/register` and `/forbidden` under throttling.

- [X] T034 [P] [US3] Make `app/(auth)/login/loading.tsx` and `app/(auth)/register/loading.tsx` return `null` (the auth layout already renders the card)
- [X] T035 [P] [US3] Add `ForbiddenSkeleton` to `components/skeletons/detail-skeletons.tsx` (eyebrow "Access", pulse title and description, one button-shaped bar) and point `app/forbidden/loading.tsx` at it
- [X] T036 [P] [US3] Add `MinimalSkeleton` (header bars plus 3 block rows) to `components/ui/skeleton.tsx` and point `app/loading.tsx` at it
- [ ] T037 [US3] Add unit cases in `tests/unit/skeletons.test.tsx` (forbidden, minimal; login and register loading render nothing) and Playwright cases in `tests/e2e/page-skeletons.spec.ts` asserting `/login` and `/register` show no "Loading…" text and `/forbidden` shows its skeleton

**Checkpoint**: all three stories complete.

---

## Phase 6: Polish and cross-cutting

- [X] T038 Delete the old `components/ui/page-loading.tsx` and confirm with a search that nothing imports it and no `Loading…` visible text remains under `app/` and `components/`
- [X] T039 [P] Add a "Loading states" note to `DESIGN.md` describing the skeleton primitives, the static-title rule and the reduced-motion rule
- [ ] T040 [P] Add an e2e case in `tests/e2e/page-skeletons.spec.ts` that enables `prefers-reduced-motion` and asserts skeleton placeholders have no running animation, and one that checks dark theme placeholders are visible
- [ ] T041 [P] Add an e2e case confirming a filter, search and page change on one list page (Expenses) shows no skeleton rows (FR-011)
- [ ] T042 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e` and `corepack pnpm check`, and fix any failures
- [ ] T043 Run the manual walkthrough in `specs/025-page-skeleton-loading/quickstart.md` at 360 px (Playwright, not the hidden preview pane) and note results in the quickstart

---

## Dependencies and execution order

- Phase 1, then Phase 2 (T003 to T004 first; T005 and T006 in parallel).
- US1, US2 and US3 depend only on Phase 2 and can run in any order or in parallel; they share `components/ui/skeleton.tsx` (no edits after Phase 2 except T036), `tests/unit/skeletons.test.tsx` and `tests/e2e/page-skeletons.spec.ts`, so test tasks for different stories must be applied one at a time.
- Within a story: compositions before route wiring before tests.
- T013 needs T010. T014 to T017 need T007. T018 needs T008. T019 needs T009. T020 needs T011. T021 needs T012. T028 to T031 need T024 to T027. T035 and T036 are independent of the others in US3.
- Phase 6 follows all stories; T038 only after every `loading.tsx` is re-pointed.

## Parallel example (US1)

```text
T007, T008, T009, T010, T011, T012   # six different composition files
then T014 to T021 in parallel        # eight different loading.tsx files
```

## Implementation strategy

- **MVP**: Phase 1, Phase 2 and US1 (T001 to T023). The nine busiest pages are fixed and shippable alone.
- Then US2 (detail pages), then US3 (auth, forbidden, root), then Polish.
- Keep `page-loading.tsx` until the last route is re-pointed so the build never breaks mid-way (T038 deletes it).
