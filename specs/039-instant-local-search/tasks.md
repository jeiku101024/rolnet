---

description: "Task list for Instant Search Filtering"
---

# Tasks: Instant Search Filtering

**Input**: Design documents from `/specs/039-instant-local-search/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/search-behavior.md, quickstart.md

**Tests**: Included. The plan and quickstart call for unit and e2e checks.

**Organization**: by user story. No schema, API or dependency changes.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [x] T001 Create and switch to branch `039-instant-local-search` from `dev` (carry no 038 changes); confirm `git status` is clean of unrelated edits.

## Phase 2: Foundational

**Purpose**: the shared search box must behave correctly in local mode before any screen relies on it.

- [x] T002 Read `components/ui/list-search.tsx` and confirm in local mode (`local={true}`): no `startTransition`/`router.replace`, `pending` never true (no "Searching…", `aria-busy` false), Enter does not navigate, Clear empties, refocuses and clears `q` in the address via `replaceState`. Fix only gaps found, keeping the non-local path unchanged.
- [x] T003 [P] Add unit tests in `tests/unit/list-search.test.tsx`: in local mode typing calls `onType` on every keystroke, never calls `router.replace`, shows no "Searching…", updates `q` via `history.replaceState`, and Clear restores the empty value and address.

**Checkpoint**: shared search box verified.

## Phase 3: User Story 1 - Participant search filters as I type (Priority: P1) 🎯 MVP

**Goal**: participants cards narrow on every keystroke with no server reload.

**Independent Test**: on Sinking Fund → Participants, type a name letter by letter; cards narrow each time, no "Searching…", no navigation request; sort keeps the text.

- [x] T004 [US1] In `components/sinking-fund/participants-view.tsx`, pass `local` to `ListSearch` so typing no longer calls `router.replace`.
- [x] T005 [US1] In `components/sinking-fund/participants-view.tsx`, build the sort `router.replace` href from the current address (`window.location.search`) or the typed text instead of the server `searchParams`, so changing Sort keeps the search text (FR-007).
- [x] T006 [US1] In `components/sinking-fund/participants-view.tsx`, choose the empty message ("No participants match this search.") from the typed text (`needle`), not `params.q`, and add a "Clear search" button that empties the text and address (FR-008).
- [x] T007 [P] [US1] Add unit test `tests/unit/participants-search.test.tsx`: typing narrows cards per keystroke, case-insensitive and trimmed; no match shows the empty message and Clear restores all; sort change keeps the text.
- [ ] T008 [P] [US1] Add e2e test in `tests/e2e/sinking-fund.spec.ts`: typing in "Search participants" fires no document/RSC navigation request and cards narrow; reload with `?q=` restores the filter. (written; not yet run: needs a demo-mode server)

**Checkpoint**: participants search is instant and independently testable.

## Phase 4: User Story 2 - Units search filters as I type (Priority: P2)

**Goal**: Units list matches the participants behavior.

**Independent Test**: on Units, type part of a name, plate, or status; rows narrow per keystroke; a filter or "Show archived" change keeps the text.

- [x] T009 [US2] Verify `components/ui/local-table.tsx` and `app/(owner)/units/page.tsx`: no pending state while typing; the sort, filter and archived links carry the on-screen `q`, and the `resetKey` re-seed keeps the text. Fix only gaps found.
- [x] T010 [P] [US2] Add a unit test in `tests/unit/local-table.test.tsx`: rows filter per keystroke on `row.text`, page resets to 1, empty message with Clear shows when nothing matches, and the links built from `current` include `q`.

**Checkpoint**: Units verified.

## Phase 5: User Story 3 - Drivers search filters as I type (Priority: P2)

**Goal**: Drivers list matches the same behavior.

**Independent Test**: on Drivers, type part of a name, role, unit, or contact; rows narrow per keystroke; clearing restores all.

- [x] T011 [US3] Verify `app/(owner)/drivers/page.tsx`: the row `text` covers name, phone, and license number (FR-003), and sort/filter keep `q`. Fix only gaps found.
- [x] T012 [P] [US3] Extend `tests/unit/drivers-list-board.test.ts` or `tests/unit/local-table.test.tsx` with a driver-row case searching by phone and license number.

**Checkpoint**: all three screens behave the same.

## Phase 6: Polish & Cross-Cutting

- [ ] T013 Manual pass at 360 px and desktop following `specs/039-instant-local-search/quickstart.md` on Participants, Units, and Drivers (typing, Clear, reload with `?q=`, Back/Forward, sort/filter change).
- [ ] T014 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm test:e2e`; fix failures.

## Dependencies & Execution Order

- Phase 1 → Phase 2 → stories. T002 blocks T004; T003 is independent of T004.
- US1 (T004–T008) is the MVP; US2 and US3 depend only on Phase 2 and can run in parallel with US1 (different files).
- T005 and T006 edit the same file as T004, so run them in order. T013–T014 come last.

## Parallel Examples

- After T002: T003, T009, T011 run together.
- After T004–T006: T007 and T008 together.

## Implementation Strategy

1. MVP: Phases 1–3 (participants), validate with T007/T008 and the quickstart.
2. Then Units and Drivers verification (T009–T012), mostly tests since the code already filters locally.
3. Finish with T013–T014.
