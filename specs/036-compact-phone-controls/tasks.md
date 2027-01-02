---

description: "Task list for Compact Phone Controls"
---

# Tasks: Compact Phone Controls

**Input**: Design documents from `/specs/036-compact-phone-controls/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/toolbar-ui.md

**Tests**: Not requested as TDD; one Playwright spec and a small unit test are included in Polish to prove the 360/320 px criteria.

**Format**: `- [ ] [ID] [P?] [Story] Description with file path`. Phone = below Tailwind `sm` (40rem). Use tokens only (no hex, no arbitrary sizes), shadcn `base-nova` components, no new packages. Read `node_modules/next/dist/docs/` before changing client/server boundaries (AGENTS.md).

## Phase 1: Setup

- [x] T001 Read `DESIGN.md`, `components/ui/list-controls.tsx`, `components/ui/paged-list.tsx`, `components/ui/list-search.tsx`, `components/ui/sheet.tsx`, `components/ui/dropdown-menu.tsx` and list every page that calls `listView(...)` with `action`, `aside` or `controls` (Units, Drivers, Expenses, Remittances, Documents, Sinking fund, Audit, mileage) and confirm which of them render through `ListToolbar`/`ListFrame` (known users: Units, Drivers, Expenses, Remittances, Audit, unit mileage, sinking fund views; Documents has its own toolbar) into a scratch note to confirm scope

## Phase 2: Foundational (blocks all stories)

- [x] T002 [P] Add a `side="bottom"` variant to `components/ui/sheet.tsx`: full width, `max-h` 85dvh, rounded top corners, inner scroll, bottom safe-area padding, slide-up using existing `--motion-*` tokens, no animation under `prefers-reduced-motion`, and while open the browser Back button closes it (push a history entry on open, pop on close); close button label configurable (`closeLabel`, default "Close")
- [x] T003 [P] Create `components/ui/add-button.tsx`: `<AddButton label="Add a unit" />` renders a primary Button with `Plus` icon and `<span className="max-sm:sr-only">{label}</span>`, `max-sm:size-11 max-sm:px-0`, forwards props so it works as a `DialogTrigger` `render` target, exposes the full name to assistive tech on phones
- [x] T004 Extend `ListView` in `components/ui/paged-list.tsx` with `secondary?: ReactNode` and add `"secondary"` to the `listView()` options pick (data-model.md)

**Checkpoint**: Sheet bottom variant, AddButton and the `secondary` slot exist; nothing visible changed yet.

## Phase 3: User Story 1 - Icon-only Add with a wider search bar (P1) 🎯 MVP

**Goal**: Add is a plus icon beside a wider search on phones, on every list page.

**Independent Test**: At 360 px on Units, Drivers and Expenses, Add shows only a plus, is 44×44, named "Add …", and the search field is no narrower than before (Filters now shares its row) with its placeholder fully readable; at 768 px the label returns.

- [x] T005 [P] [US1] Switch the trigger in `components/units/add-unit-dialog.tsx` to `AddButton` (label "Add a unit")
- [x] T006 [P] [US1] Switch the trigger in `components/drivers/add-driver-dialog.tsx` to `AddButton` (label "Add a driver")
- [x] T007 [P] [US1] Switch the trigger in `components/expenses/expense-dialog.tsx` to `AddButton` (label "Add expense")
- [x] T008 [US1] In `components/ui/paged-list.tsx` `ListToolbar`, render `list.action` inside the same row as the search (pass it to `ListControls` as an `action` prop) instead of the separate flex-wrap block, so search is `flex-1 min-w-0` and Add is a fixed-size item
- [x] T009 [US1] In `components/ui/list-controls.tsx` `ListControls`, make the first row `flex items-center gap-2 flex-nowrap` with `search` flex-1, then Filters, then `action`; remove the `basis-full` search wrapping on phones
- [x] T010 [US1] In `components/ui/list-search.tsx`, remove the reserved `pr-28` unless text is present, and show the Clear control as an `X` icon button (name "Clear search") on phones so the placeholder is not cut off
- [x] T011 [US1] Move Expenses and Remittances report buttons out of `action`: pass them as `secondary` in `app/(operations)/expenses/page.tsx` (line ~82) and `components/remittances/remittances-list.tsx` (line ~49), leaving only the Add dialog in `action`
- [x] T012 [US1] Make the empty-state call to action compact and non-duplicate: in the Units, Drivers and Expenses pages' `EmptyState` use, replace the second large Add button with a compact text-size button (plus icon and short label, e.g. "Add expense") that opens the same dialog, so the empty state keeps a call to action without a large button (`app/(operations)/expenses/page.tsx` line ~90 and the matching Units/Drivers empties)

**Checkpoint**: User Story 1 works alone; MVP shippable.

## Phase 4: User Story 2 - Compact, friendly filters (P1)

**Goal**: One Filters icon with badge opens a bottom sheet with date and all other filters; chips show active ones.

**Independent Test**: At 360 px on Expenses and Units, Filters icon → sheet → pick date + status → Apply: badge, chips and list update; Reset clears; Escape/outside tap closes without applying; From and To sit side by side.

- [x] T013 [US2] In `lib/pagination/list-controls.ts` add an `extraToggles` list to `ListControlsView` (each: `param`, `label`, `checked`, `href`, `count?`) that a page fills itself; these toggles keep their own page-level URL parameter (e.g. Units `archived=1`), are counted in `count` (Filters badge) and produce a chip; they are not part of `list-control-specs.ts`
- [x] T014 [US2] In `components/ui/list-controls.tsx`, below `sm` render Filters as a 44×44 icon button with count badge (date range counts as one) that opens a bottom `Sheet` (T002); keep the existing inline panel and buttons from `sm` up, with smaller controls (`h-9`, `text-label`)
- [x] T015 [US2] Build the sheet body in `components/ui/list-controls.tsx`: date options as small wrapping `aria-pressed` toggle chips (Any, Today, Yesterday, This week, This month, Custom), From/To in a 2-column grid when Custom, filter selects two per row using small `FilterSelect`, toggle filters as checkboxes; draft state copied on open, discarded on close
- [x] T016a [US2] Make the sheet's Apply, Reset and chip removal work in both modes: server lists (URL `router.replace`) and local lists (Units and Drivers via `LocalHandlers` in `components/ui/local-table.tsx`, which filter in the browser); verify both in `components/ui/list-controls.tsx` and `components/ui/paged-list.tsx`
- [x] T016 [US2] Add the sheet footer in `components/ui/list-controls.tsx`: "Reset" (clears draft and applies with all filter params and dates null) and "Apply" (applies draft in one `go()` call, closes); header has title "Filters" and a close button
- [x] T017 [US2] Replace the date button and chips row in `components/ui/list-controls.tsx` with one single-line, horizontally scrollable chips row (`overflow-x-auto`, no wrap; scrolling replaces the "+N more" option) that includes a date-range chip; "Clear all" shows only when any chip exists; hide the whole control when the page has neither dates nor selects
- [x] T018 [US2] Make `FilterSelect` and the `field`/`toolButton` class constants in `components/ui/list-controls.tsx` smaller on `sm`+ (`h-9`, `px-2.5`, `text-label`; `touch-target` kept on phone taps), verifying focus outlines and dark mode use tokens

**Checkpoint**: Stories 1 and 2 both work independently.

## Phase 5: User Story 3 - One slim summary line (P2)

**Goal**: Count, total, links and Sort share one line; extras stop adding rows.

**Independent Test**: At 360 px with records, the first record row is visible without scrolling on Units, Drivers and Expenses; "Show archived" is inside the sheet.

- [x] T019 [US3] In `components/ui/paged-list.tsx` `ListToolbar`, restructure the lower block to one flex line: count (+ hint) and `aside` links on the left, compact Sort on the right; `note` becomes a single truncated line under it only when present
- [x] T020 [US3] In `components/ui/list-controls.tsx` `ListSort`, render a small select (`h-9`, label `sr-only` below `sm`, visible above), width `w-auto max-w-[45%]` on phones
- [x] T021 [US3] Units only (the Drivers page has no archived toggle): in `app/(owner)/units/page.tsx` stop passing `ShowArchivedToggle` as `aside` and pass its `archived` param, label "Show archived (N)" and `toggleHref` through `extraToggles` (T013) so it renders as a checkbox in the filter sheet (and in the inline panel from `sm`), counts in the badge and shows an "Archived: shown" chip; keep `resetKey` including `showArchived`; retire `components/units/show-archived-toggle.tsx` if unused
- [x] T022 [US3] Keep the Drivers "Available for assignment · Preview dropdown" text as small `aside` content on the summary line in `app/(owner)/drivers/page.tsx`
- [x] T023 [US3] Make the Units "List view / Daily assignment view" switch compact on phones (smaller padding and text) in the List view / Daily assignment view tabs (locate with `grep -rn "List view" components app`, rendered by `app/(owner)/units/page.tsx`)

## Phase 6: User Story 4 - Same pattern on every list page (P2)

**Goal**: All search/Add/filter pages follow the toolbar pattern; secondary actions live in a ⋯ menu.

**Independent Test**: Visit every list page at 360 px; toolbar, chips and summary line match; pages without filters show no Filters button; Expenses/Remittances have ⋯ opening the report overlay.

- [x] T024 [US4] Add optional controlled props (`open`, `onOpenChange`, `hideTrigger`) to `components/reports/download-report-button.tsx`, keeping the current behavior by default
- [x] T025 [US4] In `components/ui/paged-list.tsx`/`list-controls.tsx`, render `secondary` inline from `sm` and, below `sm`, inside a ⋯ `DropdownMenu` (`components/ui/dropdown-menu.tsx`, 44×44 trigger named "More actions") that only renders when `secondary` exists; menu item "Download report" opens the report overlay via T024
- [x] T026 [P] [US4] Apply the toolbar to the other `ListToolbar` callers and confirm no empty Filters icon: `components/sinking-fund/transactions-view.tsx`, `components/sinking-fund/participant-history.tsx`, `components/units/mileage-section.tsx`, `app/(owner)/audit/page.tsx`; for `components/documents/documents-workspace.tsx`, which has its own toolbar, only make its Add control icon-only on phones with `AddButton`; adjust props only where needed
- [x] T027 [P] [US4] Update `components/skeletons/list-skeletons.tsx` so loading skeletons match the new one-row toolbar height

## Phase 7: Polish & Cross-Cutting

- [ ] T028 [P] Add Vitest unit tests for the toggle filter and badge/chip counting in `tests/unit/` (new file `list-controls-toggle.test.ts`)
- [x] T029 [P] Add `tests/e2e/compact-phone-controls.spec.ts`: at 360×640 and 320×640 check one-row toolbar, no horizontal overflow, Add named and ≥44 px, sheet open/apply/reset/close-without-apply, chips, ⋯ menu on Expenses, search field no narrower than before at 360 px and a one-row toolbar at 320 px, first row visible on Units, Apply/Reset/chip removal on a server list (Expenses) and a local list (Units, Drivers), Back button closes the sheet, archived toggle inside the sheet on Units, and 768 px shows the labelled Add
- [ ] T030 Extend `tests/e2e/accessibility-mobile.spec.ts` for the new icon buttons, sheet focus trap and return, dark mode contrast, and no sheet animation with reduced motion emulated
- [x] T031 Update `DESIGN.md` with the phone toolbar rules (icon Add, Filters sheet, chips, summary line, ⋯ menu) and `docs/DEVELOPMENT.md` if it documents list controls
- [ ] T032 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`, then walk `quickstart.md` at 360 px and 768 px

## Dependencies & Execution Order

- Setup (T001) → Foundational (T002–T004) → stories.
- US1 (T005–T012) needs T003, T004; US2 (T013–T018, T016a) needs T002 and shares `list-controls.tsx` with US1, so do US1 first.
- US3 needs US2's toggle filter (T013); US4 needs T004, T024 before T025.
- Polish last.

## Parallel Opportunities

- T002 ∥ T003; T005 ∥ T006 ∥ T007; T026 ∥ T027; T028 ∥ T029.
- Tasks editing `components/ui/list-controls.tsx` (T009, T014–T018, T020, T025) run in order.

## Implementation Strategy

- **MVP**: Phases 1–3 (icon Add + wider search) ship on their own.
- Then US2 (filters sheet), US3 (summary line), US4 (consistency and ⋯ menu), then Polish.
