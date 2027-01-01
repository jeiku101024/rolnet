# Tasks: Approve and Reject Button Redesign

**Input**: Design documents from `/specs/030-approve-reject-buttons/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: Included, because the plan requires unit tests, an e2e spec and the contrast check.

**Format**: `- [ ] T### [P?] [US?] Description with file path`. `[P]` means a different file and no dependency on an unfinished task.

## Phase 1: Setup

- [x] T001 Confirm the branch is `030-approve-reject-buttons` and the baseline is green: run `corepack pnpm lint`, `corepack pnpm typecheck` and `corepack pnpm test`, and note any failures that already exist.

---

## Phase 2: Foundational (blocks all user stories)

**Purpose**: the shared button styles and the page actions that every story builds on.

- [x] T002 [P] Add a `success` variant to `buttonVariants` in `components/ui/button.tsx`: filled `bg-ok text-canvas`, hover `bg-[color-mix(in_oklch,var(--color-ok),var(--foreground)_12%)]` (same `color-mix` style as `secondary`; the token is `--color-ok`, there is no `--ok`), no hex colors. Add `cursor-pointer` to the base classes, `aria-disabled:cursor-not-allowed aria-disabled:opacity-50` for the blocked state, and `motion-reduce:active:translate-y-0` so the press nudge is removed under reduced motion. Leave existing variants and `disabled:` behavior unchanged.
- [x] T003 [P] In `components/forms/form-status.tsx`, add `motion-reduce:animate-none` to the spinner in `SavingLabel` so it is static under reduced motion (FR-013).
- [x] T004 (moved) Done together with T006, because the page's inline forms still call the old action signature until they are replaced; see T006.

**Checkpoint**: button variant and page actions ready.

---

## Phase 3: User Story 1 - Clear Approve and Reject buttons (Priority: P1) 🎯 MVP

**Goal**: Approve, Reject and Deactivate look like real, distinct buttons with icons and labels, and fit at 360 px.

**Independent Test**: Open Staff accounts with a pending row and check that both buttons look like buttons, differ clearly and stay readable with color removed, including at 360 px.

- [x] T005 [US1] Create `components/settings/staff-row-actions.tsx` (client component) with props `{ userId, status, approve, reject, deactivate }` as in `contracts/ui.md`. Render, for `pending`: Approve (`variant="success"`, lucide `Check`, label "Approve") and Reject (`variant="destructive"`, lucide `X`, label "Reject"); for `approved`: Deactivate (`variant="outline"`, lucide `UserMinus`, label "Deactivate"); nothing otherwise. Icons are `aria-hidden`. Wrap in `flex flex-wrap gap-2`. Use the default 44 px size; no hex colors or arbitrary sizes.
- [x] T006 [US1] In `app/(owner)/settings/staff/page.tsx` (this also does T004, in one change so `typecheck` never breaks): change the `approve`, `reject` and `deactivate` server actions to take `(userId: string)` and return the `ActionResult` from `approveStaff`, `rejectStaff(userId, "Rejected by owner")` and `setStaffStatus(userId, "deactivated")` instead of calling `redirect`; remove the `finish()` helper, its comment and the `?error=1` banner; keep `requirePermission("manage_users")` and every server-side rule untouched. Then replace the three inline `<form>` blocks in the Actions cell with `<StaffRowActions userId={person.user_id} status={person.account_status} approve={approve} reject={reject} deactivate={deactivate} />` and add `data-record-id={person.user_id}` to the row's `<tr>`.
- [x] T007 [US1] Create `tests/unit/staff-row-actions.test.tsx` with render tests: pending shows Approve and Reject each with an icon and its label; approved shows only Deactivate; rejected and deactivated show no buttons; the buttons use the `success`, `destructive` and `outline` looks.
- [x] T008 [P] [US1] Create `tests/e2e/staff-buttons.spec.ts` for the `mobile` (360 px) project, in the style of `tests/e2e/tab-highlight.spec.ts`: sign in (demo mode), open `/settings/staff`, assert the page has no horizontal scroll, and, when a pending row exists, that both buttons are fully inside the viewport, do not overlap and are at least 44 px high; otherwise skip the row assertions with a note that demo mode has no staff rows.

**Checkpoint**: the new look works at phone width. MVP is shippable here.

---

## Phase 4: User Story 2 - Pointer, press and keyboard feedback (Priority: P1)

**Goal**: hover, pressed, focus and busy states are visible and distinct.

**Independent Test**: Hover, press and hold, and tab onto each button; each state differs from rest; a busy button shows a blocked cursor.

- [x] T009 [US2] In `components/settings/staff-row-actions.tsx`, make every button use `aria-disabled` (not `disabled`) and ignore its click while the row is busy, so the blocked cursor shows and keyboard focus stays on the button (research R5). Keep the base focus ring and hover styles from T002.
- [x] T010 [P] [US2] Extend `tests/unit/dark-token-contrast.test.ts` to assert `--token-canvas` on `--token-ok` reaches at least 4.5:1 in both the light and dark token sets. If it fails, add a `--token-on-ok` token in `app/globals.css` (light and dark), map it to `--color-on-ok`, and use `text-on-ok` in T002 instead.
- [x] T011 [US2] In `tests/unit/staff-row-actions.test.tsx`, add tests: a busy row gives every button `aria-disabled="true"` with the blocked-cursor and dimmed classes; the enabled buttons carry `cursor-pointer` and the `motion-reduce:active:translate-y-0` class.

**Checkpoint**: states are in place and the new colors are checked for contrast.

---

## Phase 5: User Story 3 - Click animation and screen update (Priority: P1)

**Goal**: a press shows progress at once, the row updates in place and glows, and a failure leaves the row alone with a clear notice.

**Independent Test**: Approve a pending registration and watch the spinner, the badge flip, Approve and Reject vanish, Deactivate appear and the row glow.

- [x] T012 [US3] In `components/settings/staff-row-actions.tsx`, add row state `busy: "approve" | "reject" | "deactivate" | null` and `notice: string | null`, plus a `useRef` guard. On a press: return if the guard is set; set the guard and `busy`; clear `notice`; call the matching action inside `startTransition`; in `finally` clear the guard and `busy`. The pressed button shows `<SavingLabel label="Approving…" | "Rejecting…" | "Deactivating…" />` from `components/forms/form-status.tsx` and `aria-busy="true"`; the state change is synchronous so it shows within 100 ms (FR-007, FR-008).
- [x] T013 [US3] In `components/settings/staff-row-actions.tsx`, on `{ ok: true }` call `markSaved(userId)` from `useSaveFeedback()` (`components/ui/save-feedback.tsx`) so the changed row glows (FR-009, FR-010). Do not navigate, so search, sort and page stay (FR-012).
- [x] T014 [US3] In `components/settings/staff-row-actions.tsx`, on `{ ok: false }` show `result.message` (for a failed Deactivate, append " If this is the only owner account, it must stay approved.", because the action returns no code that identifies the last-owner refusal) in a `<p role="alert" className="text-body-sm text-danger">` under the buttons; on a thrown error show `clientErrorMessage(error)` from `components/forms/use-action-form.ts`. Busy always clears so the buttons never stay locked (FR-011, edge case).
- [x] T015 [US3] In `tests/unit/staff-row-actions.test.tsx`, with mocked actions and a mocked `markSaved`: pressing Approve shows "Approving…" and locks both buttons; a double press calls the action once; success calls `markSaved(userId)` once; `{ ok: false, message }` shows the alert and unlocks the buttons without calling `markSaved`; a rejected promise shows the connection message and unlocks; the component never calls the router (search, sort and page stay, FR-012); Reject and Deactivate follow the same path with their own busy labels.

**Checkpoint**: full approve, reject and deactivate flow works with feedback.

---

## Phase 6: User Story 4 - Reduced motion (Priority: P2)

**Goal**: same information with only short fades and no movement.

**Independent Test**: With the OS reduce-motion setting on, approve a registration; the result is visible with fades only.

- [x] T016 [US4] Verify no other motion was introduced in `components/settings/staff-row-actions.tsx` (no scale, translate or transition beyond the base button and the row glow); fix any that was added.
- [x] T017 [US4] In `tests/unit/staff-row-actions.test.tsx`, assert the busy spinner has `motion-reduce:animate-none`. In `tests/e2e/staff-buttons.spec.ts`, add a reduced-motion check (`page.emulateMedia({ reducedMotion: "reduce" })`) that the page still loads at 360 px with no horizontal scroll and, when a pending row exists, that the button's computed `translate` does not change while pressed (optional; the unit assertion on the class is the required check).

**Checkpoint**: reduced motion honored.

---

## Phase 7: Polish and cross-cutting

- [x] T018 [P] Add a short "Action buttons" paragraph to `DESIGN.md` (Motion section): Approve is filled `success`, Reject `destructive`, Deactivate `outline`; icon plus label; busy uses `aria-disabled` with a blocked cursor; the row glow comes from `markSaved`.
- [x] T019 Run `corepack pnpm lint`, `corepack pnpm typecheck` and `corepack pnpm test`; fix failures. No schema change, so `supabase test db` is not needed.
- [x] T020 Run `corepack pnpm test:e2e --project=mobile tests/e2e/staff-buttons.spec.ts` and confirm it passes or skips only the row assertions.
- [ ] T021 Walk through `quickstart.md` on the live dev server (:3000) against `rolnet-dev` at 360 px: register a test staff account, approve one, reject one, deactivate one, try a double tap and a refused last-owner change, also open two browser tabs on the same pending account, act in both, and confirm the second shows the current status or the notice; optionally show the pending row to a few owners with color removed (SC-001). Record the result in `specs/030-approve-reject-buttons/quickstart.md` (ask before changing any live data).

---

## Dependencies and order

- Phase 1 → Phase 2 → Phases 3 to 6 → Phase 7.
- Phase 2: T002, T003 are parallel; T004 is folded into T006.
- US1 (T005 to T008) comes first and is the MVP. US2 (T009 to T011) and US3 (T012 to T015) edit the same component file as US1 and each other, so do them in order T005 → T009 → T012 → T013 → T014; T010 (contrast test) is parallel; T007, T011 and T015 share `staff-row-actions.test.tsx` and T008 and T017 share `staff-buttons.spec.ts`, so those are done one at a time.
- US4 (T016, T017) needs US3 done.

## Parallel examples

- After Phase 1: T002 and T003 can run together (two different files).
- US1 tests: T007 and T008 together (two different files; T008's e2e file is later edited by T017).
- US2: T010 with T011 (different files).

## Implementation strategy

- **MVP**: Phases 1 to 3 (new look, phone width). Ship-worthy alone, but the buttons would still redirect, so finish US2 and US3 in the same branch; they are small.
- Then US2 (states), US3 (progress and in-place update), US4 (reduced motion), polish and the manual walkthrough.

## Summary

| Story | Tasks |
|-------|-------|
| Setup | 1 (T001) |
| Foundational | 3 (T002, T003, T004 folded into T006) |
| US1 | 4 (T005 to T008) |
| US2 | 3 (T009 to T011) |
| US3 | 4 (T012 to T015) |
| US4 | 2 (T016, T017) |
| Polish | 4 (T018 to T021) |
| **Total** | **21** |
