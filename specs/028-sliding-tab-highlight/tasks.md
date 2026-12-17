# Tasks: Sliding Tab Highlight

**Input**: Design documents from `/specs/028-sliding-tab-highlight/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui.md, quickstart.md

**Tests**: Included. The plan lists unit and Playwright tests, and CLAUDE.md requires lint, typecheck and tests to pass.

**Organization**: Grouped by user story. Presentation only: no database, API or migration work.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2, US3 from spec.md

## Phase 1: Setup

**Purpose**: Shared token and doc rule before any component work

- [x] T001 Add `--motion-slide: 260ms;` next to the other `--motion-*` tokens (after `--motion-swap`) in `app/globals.css`
- [x] T002 [P] Add one bullet to the Motion section of `DESIGN.md`: segmented controls use one indicator moved with `translate` and `scale` over `--motion-slide`; reduced motion cross-fades in 100 ms with no travel

---

## Phase 2: Foundational

**Purpose**: The measuring hook every story depends on

**⚠️ CRITICAL**: US1, US2 and US3 all build on this hook

- [x] T003 Create `hooks/use-sliding-indicator.ts`: `useSlidingIndicator(groupRef, value)` returns `{ x, y, w, h, base, ready }`. In `useLayoutEffect`, read `offsetLeft`, `offsetTop`, `offsetWidth`, `offsetHeight` of the group's `[data-pressed]` child; re-run when `value` changes; attach a `ResizeObserver` on the group that re-measures (rotation, font load, label change, wrap). `base` is the first measured non-zero width. `ready` stays false until the first measurement with `w > 0`, then flips true on the next animation frame. Disconnect the observer on unmount. Follow the style of `hooks/use-compact-height.ts`.
- [x] T004 [P] Unit test `tests/unit/use-sliding-indicator.test.ts`: with mocked offsets, asserts measured values, `ready` false until a non-zero width, re-measure on `value` change and on a fired ResizeObserver callback, and observer disconnect on unmount

**Checkpoint**: Hook measures correctly in isolation

---

## Phase 3: User Story 1 - Highlight glides to the chosen tab (Priority: P1) 🎯 MVP

**Goal**: The yellow highlight slides from the old option to the new one and rests exactly behind it.

**Independent Test**: Open Units, press "Daily assignment view": the highlight travels and ends under the label within 0.35 s; reload: it is already in place with no slide.

### Tests for User Story 1

- [x] T005 [P] [US1] Unit test `tests/unit/toggle-group.test.tsx`: renders an `aria-hidden` indicator; sets `--seg-x`, `--seg-y`, `--seg-w`, `--seg-h` from the pressed item; `data-ready` is false on first render and true after measuring; changing `value` updates the variables; pressing the selected item calls nothing (through `SegmentedToggle`); `onChange` fires once for another option
- [x] T006 [P] [US1] Playwright `tests/e2e/tab-highlight.spec.ts`: on the Units page press "Daily assignment view" and assert the indicator's computed `translate` changes over time (proves motion) and that its final box is within 1 px of the pressed button; reload and assert no transition ran on first display

### Implementation for User Story 1

- [x] T007 [US1] In `components/ui/toggle-group.tsx`: make `ToggleGroup` `relative`, keep a ref to its root, call `useSlidingIndicator`, and render `<span aria-hidden className="seg-indicator" data-ready={ready} style={{ "--seg-x": ..., "--seg-y": ..., "--seg-w": ..., "--seg-h": ..., "--seg-base": ... }} />` before `{children}`. `ToggleGroup` must still forward `className` and all other props, and read `value` from props for the hook
- [x] T008 [US1] In `components/ui/toggle-group.tsx` `ToggleGroupItem`: add `relative z-10`, remove `data-pressed:bg-brand-soft`, keep `hover:bg-brand-soft` and `data-pressed:text-brand-dark`
- [x] T009 [US1] Add `.seg-indicator` to `app/globals.css`: `position: absolute; left: 0; top: 0; width: var(--seg-base); height: var(--seg-h); border-radius: var(--radius-sm); background: var(--token-brand-soft); transform-origin: left top; translate: var(--seg-x) var(--seg-y); scale: calc(var(--seg-w) / var(--seg-base)) 1; pointer-events: none;` with `transition: translate var(--motion-slide) var(--motion-ease-out), scale var(--motion-slide) var(--motion-ease-out)` only when `[data-ready="true"]`. Use only existing tokens, no hex values, and never transition `width`, `left` or `top`

**Checkpoint**: Units "List view | Daily assignment view" slides and works as before

---

## Phase 4: User Story 2 - Same behavior on every segmented control (Priority: P1)

**Goal**: Every segmented control shares the animation, including wrapped and in-dialog ones.

**Independent Test**: Visit each control in quickstart step 2 and 3; all slide, and dialogs do not fly the highlight in on open.

### Tests for User Story 2

- [x] T010 [P] [US2] Extend `tests/unit/toggle-group.test.tsx`: a `flex-wrap` group whose pressed item is on the second row yields a non-zero `--seg-y`; a group that starts with zero width (hidden) keeps `data-ready` false until the observer reports a width
- [x] T011 [P] [US2] Extend `tests/e2e/tab-highlight.spec.ts`: Sinking fund `Transactions | Top participants | Participants` (first to last in one press, indicator passes through the middle), `Total savings | Deposits`, `All time | Monthly | Weekly`, and the Add transaction type picker opening with the indicator already in place

### Implementation for User Story 2

- [x] T012 [US2] Audit every `ToggleGroup`/`SegmentedToggle` consumer (`components/units/units-view-toggle.tsx`, `components/remittances/view-toggle.tsx`, `components/sinking-fund/view-toggle.tsx`, `components/sinking-fund/top-view.tsx`, `components/sinking-fund/dialogs/add-transaction-dialog.tsx`, `components/forms/report-export-form.tsx`, `components/drivers/absence-dialog.tsx`, `components/drivers/add-driver-dialog.tsx`); fix any class that sets its own pressed background or `overflow-hidden`, or a `relative` conflict, so the indicator shows and is not clipped. No consumer should need more than a class tweak
- [x] T013 [US2] Verify the unequal-width and wrapped cases in the browser at 360 px (Sinking fund view toggle with `flex-1` items, Add transaction type picker with `flex-wrap`) and adjust the hook or CSS if the rest position is off by more than 1 px

**Checkpoint**: All controls slide; no consumer keeps a stale yellow background on its own button

---

## Phase 5: User Story 3 - Comfortable for everyone (Priority: P2)

**Goal**: Reduced-motion users get a 100 ms cross-fade with no travel; keyboard focus stays visible.

**Independent Test**: With reduced motion on, switching options shows no travel; tabbing through a control keeps the focus ring visible.

### Tests for User Story 3

- [x] T014 [P] [US3] Extend `tests/unit/toggle-group.test.tsx`: when `matchMedia("(prefers-reduced-motion: reduce)")` matches, a ghost element is rendered at the previous position after a value change and removed on `animationend`; a second change replaces the ghost rather than adding one
- [x] T015 [P] [US3] Extend `tests/e2e/tab-highlight.spec.ts`: with `reducedMotion: "reduce"`, the indicator has no `translate` transition and the new position is applied immediately; focus a toggle button with the keyboard, change the selection with arrow keys, and assert the focus ring is still visible

### Implementation for User Story 3

- [x] T016 [US3] In `components/ui/toggle-group.tsx`: when reduced motion is preferred, keep the previous measured box in a `ghost` state on a value change and render `<span aria-hidden className="seg-ghost" ... onAnimationEnd={clear} />`; replace any existing ghost on a new change
- [x] T017 [US3] Add to `app/globals.css`: `@keyframes seg-fade-in` and `seg-fade-out` (opacity only), `.seg-ghost` (same geometry and color as `.seg-indicator` using its own `--seg-gx`, `--seg-gy`, `--seg-gw`, `--seg-gh`), and inside the existing `@media (prefers-reduced-motion: reduce)` block: `.seg-indicator { transition: none; animation: seg-fade-in 100ms linear; }` and `.seg-ghost { animation: seg-fade-out 100ms linear forwards; }`. The fade-in must replay on each change (key the indicator or toggle a data attribute)
- [x] T018 [US3] Check the focus ring against the indicator: items already have `z-10`; confirm in the browser that the ring is not covered or clipped by the indicator or the group's padding, and adjust the item `focus-visible` class if it is

**Checkpoint**: Reduced motion and keyboard behave as specified

---

## Phase 6: Polish & Cross-Cutting

- [x] T019 [P] Run `corepack pnpm lint`, `corepack pnpm typecheck` and `corepack pnpm test` (lint and typecheck may show errors from the `.claude/worktrees` copy and stale `.next` types; confirm none are in `app/`, `components/`, `hooks/`, `tests/`)
- [x] T020 (passed 10/10 on mobile + landscape-740x360 against demo-mode dev server) [P] Run `corepack pnpm test:e2e -- tests/e2e/tab-highlight.spec.ts` at the 360 px `mobile` project and the 027 `landscape` project
- [ ] T021 Walk through `specs/028-sliding-tab-highlight/quickstart.md` on the :3000 dev server in light and dark themes (the hidden preview pane does not hydrate; use Playwright or the live dev server)
- [x] T022 Confirm no `width`, `height`, `left` or `top` transition exists in the new CSS (`grep` `app/globals.css`) and no hex colors or arbitrary sizes in `components/ui/toggle-group.tsx`

---

## Dependencies & Execution Order

- **Setup (Phase 1)**: none. T001 and T002 can run together.
- **Foundational (Phase 2)**: T003 first; T004 after it.
- **US1 (Phase 3)**: needs T001 and T003. T007, T008, T009 touch `toggle-group.tsx` and `globals.css`, so they run in order (T007, T008, then T009). T005 and T006 can be written before or alongside.
- **US2 (Phase 4)**: needs US1 complete, since it verifies and fixes consumers of the same component.
- **US3 (Phase 5)**: needs US1 complete; edits the same file and stylesheet, so it follows US2 or runs after US1 if US2 touches different files.
- **Polish (Phase 6)**: after all stories.

### Parallel Opportunities

- T001 with T002; T004 with the US1 tests T005 and T006.
- Within each story the test tasks (marked [P]) can be written together.
- US2 and US3 implementation conflict on `components/ui/toggle-group.tsx` and `app/globals.css`, so do them one after the other.

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 and 2 (token and hook).
2. Phase 3 (indicator in `ToggleGroup`).
3. Stop and check Units and Sinking fund by hand before continuing.

### Incremental Delivery

1. MVP: the slide on every control (US1 already reaches all of them through the shared group).
2. US2: audit consumers and confirm wrapped and in-dialog cases.
3. US3: reduced-motion cross-fade and focus-ring check.
4. Polish: full checks, quickstart, token audit.

## Notes

- One shared component carries the feature; avoid per-screen edits unless T012 finds a clash.
- Commit after each phase. Never edit pushed migrations (none are involved).
- Branch: `028-sliding-tab-highlight` (spec PR is 50; tasks and code can follow on the same branch once it merges).
