# Tasks: Free Disposition

**Input**: Design documents from `/specs/031-free-disposition/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/free-disposition.md](contracts/free-disposition.md), [quickstart.md](quickstart.md)

**Tests**: Included. The project's done rule requires lint, typecheck and tests, and pgTAP coverage for every schema change.

**Organization**: Grouped by user story. US1 is the MVP.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1, US2 or US3 from the spec
- Money is integer centavos; format only with `lib/money/centavos.ts`. No hex colors or arbitrary sizes in components.

## Phase 1: Setup

**Purpose**: Read the rules this change must follow.

- [X] T001 Read `DESIGN.md` (status badge and disabled-field rules), `docs/DEVELOPMENT.md` Remittances notes, and the Next.js guide in `node_modules/next/dist/docs/` for any client-component rule touched by `components/remittances/daily-card.tsx`; note anything that conflicts with the plan.

---

## Phase 2: Foundational (blocks all stories)

**Purpose**: Database rules, their push, and the shared type/label/validation changes every story uses.

**Migrations are never edited once pushed. Ask the user before pushing to `rolnet-dev` or running pgTAP (no local Supabase).**

- [X] T002 Create `supabase/migrations/20270101000100_remittance_disposition_free_enum.sql` containing only `alter type public.remittance_disposition add value if not exists 'free';` with a header comment explaining why it is a separate file (a new enum value can't be used in the transaction that adds it).
- [X] T003 Create `supabase/migrations/20270101000200_free_disposition_rules.sql` that: (a) drops `remittances_amount_due_centavos_check` and adds `check (amount_due_centavos >= 0)`; (b) adds `remittances_free_due_check` as `check ((disposition = 'free') = (amount_due_centavos = 0))`; (c) `create or replace function public.validate_remittance()` copying the latest body from `20261101000300_remittances_use_unit_assignments.sql` and changing only the due line to `case new.disposition when 'free' then 0 when 'overnight_overtime' then 30000 else 18000 end`; (d) `create or replace function public.remittances_set_deposit()` copying the latest body from `20261103000300_restore_payments_deposit_rule.sql` and changing only the insert line to `new.allowance_centavos := case when new.disposition = 'free' then 0 else 4000 end`; (e) `create or replace function public.validate_remittance_payment()` copying the latest body from `20261031000200_payment_check_after_approval.sql`, also selecting `disposition` with the due, and raising `23514` "A free day has nothing to remit. No payment can be recorded." when it is `free`, before the over-rental test and after the unapproved-user early return; (f) restating `revoke execute ... from public, anon, authenticated` for the three functions. Use a function replacer if editing SQL with node (`$$` gets eaten).
- [X] T004 [P] Write `supabase/tests/constraints/470_free_disposition.sql` (pgTAP, begin/rollback, modeled on `390_report_deposit_rule.sql`): Free insert gives due 0, allowance 0, deposit 0; Returned and Overnight still give 18000/30000 with allowance 4000; a non-Free row with due 0 and a Free row with due above 0 both fail with `23514`; inserting a payment on a Free remittance fails with `23514` and the free-day message; the lock trigger still refuses changing a saved row's disposition; reversing a Free remittance soft-deletes it; an approved **staff** user can insert a Free remittance (FR-014, RLS path as in `supabase/tests/rls/030_remittances_rls.sql`).
- [X] T005 Ask the user, then push both migrations to `rolnet-dev` and run the pgTAP suite through the rollback wrapper (the new 470 file and the full suite, per the "definer trigger before RLS" lesson). Fix the migrations before the push if anything fails; never edit them after. Needs T002, T003, T004.
- [X] T006 [P] In `lib/remittances/daily-board.ts` change `Disposition` to `"returned" | "overnight_overtime" | "free"` and `dueFor()` to return 0 for `free`; add `export const isFree = (d: Disposition) => d === "free"`.
- [X] T007 [P] In `lib/validation/remittances.ts` (both `z.enum` at lines 10 and 36) and `lib/domain/resource-config.ts` (line 44) add `"free"` to the disposition enum.
- [X] T008 [P] In `lib/pagination/search-specs.ts` add `free: "Free"` to `dispositionLabels` (feeds the List filter, search and the dashboard recent row).
- [X] T009 [P] Create `components/remittances/free-tag.tsx` exporting `FreeTag`: `<span className="status-badge bg-ok-soft text-ok">Free</span>` (same `status-badge` class as `RoleTag` in `driver-tag.tsx`; existing `--token-ok` / `--token-ok-soft` tokens; no new color). In `components/remittances/balance-badge.tsx` add an optional `free?: boolean` prop that renders `FreeTag` instead of the Paid/Owes badge, so every screen uses one code path.
- [X] T010 [P] Unit tests in `tests/unit/`: extend `daily-board.test.ts` (a saved Free row gives `dueCentavos` 0 and counts as recorded, received unchanged), add `free-disposition.test.ts` (`dueFor("free") === 0`, zod schemas accept `"free"` and reject unknown values, `dispositionLabels.free === "Free"`, `remittanceTotals(0, [])` gives balance 0, `BalanceBadge` with `free` renders "Free" and no "Paid"/"Owes").

**Checkpoint**: database rules are live on `rolnet-dev`, and types, labels and the tag exist; stories can start.

---

## Phase 3: User Story 1 - Record a free day on the Daily view (Priority: P1) 🎯 MVP

**Goal**: Choosing Free shows the green tag and a blocked payment field, and saving records a ₱0.00 Free day.

**Independent Test**: On a unit with an assigned driver pick Free, see the tag and blocked field, save, and get a locked card with no money owed (quickstart steps 1 to 4).

- [X] T011 [US1] In `components/remittances/daily-card.tsx` add `<option value="free">Free</option>` after Overnight / overtime; when `disposition === "free"` render `FreeTag` in place of the `formatPesos(due)` in the Rental row (keep `aria-live="polite"`), render Payment received as `disabled` with `bg-muted` and the helper text "Nothing to remit on a free day." (text, not color alone), and show Allowance and Deposit as ₱0.00.
- [X] T012 [US1] In `components/remittances/daily-card.tsx` clear `payment` when Free is selected, restore the normal rental, editable field and ₱40.00 allowance when another disposition is chosen, make `overRental` and the amount parse skip Free, include Free in the `dirty` rule (`disposition !== "returned"` already covers it), and for a saved Free card pass `free` to `BalanceBadge` (keeping the "Saved" lock). The payment field must also stay disabled while a saved Free card is being edited (after **Edit remittance**, only Notes change).
- [X] T013 [US1] In `app/actions/remittances.ts` replace the two inline due ternaries (lines 31 and 113) with `dueFor(value.disposition)`; in `saveDailyRemittance`, when the disposition is Free and `paymentCentavos > 0` return `INVALID_INPUT` "A free day has nothing to remit." before any write, and skip the payment step for Free.
- [X] T014 [P] [US1] Extend `tests/unit/daily-card.test.tsx`: selecting Free shows the tag, disables the payment input and clears a typed amount; switching back to Returned restores ₱180.00 and an editable field; saving sends `disposition: "free"` with payment 0 and `onSaved` gets `dueCentavos: 0`, `allowanceCentavos: 0`, `depositCentavos: 0`; a saved Free card is locked with the tag and no "Owes" or "Paid" badge; after **Edit remittance** on a saved Free card the payment input is still disabled and only Notes can change.
- [X] T015 [P] [US1] Add `tests/e2e/free-disposition.spec.ts` (Playwright, 360 px viewport, light and dark): pick Free, assert the tag and blocked field are visible with no horizontal scroll, the field can't be focused, save, assert the "N of M recorded" count rises and the received total doesn't; as staff, Free is selectable. Needs T005.
- [X] T016 [US1] Verify at 360 px with the preview tools or Playwright (hidden Browser pane won't hydrate): tag and helper text don't overflow the Rental row, dark theme contrast is readable.

**Checkpoint**: US1 works alone and is shippable.

---

## Phase 4: User Story 2 - Free days read correctly everywhere else (Priority: P2)

**Goal**: List view, details, dashboard, driver balances and reports show Free as "Free" (where a disposition is shown) or ₱0.00 (reports), with nothing owed.

**Independent Test**: Save a Free record, then check List view, details, dashboard and a weekly/monthly report (quickstart steps 5 to 7).

- [X] T017 [P] [US2] In `components/remittances/remittances-list.tsx` replace the inline label ternary (line 53) with `dispositionLabels[r.disposition]`, and pass `free` to `BalanceBadge` in the Balance column for Free rows.
- [X] T018 [P] [US2] In `app/(operations)/remittances/[id]/page.tsx` make the description read "Free" for Free (line 34 currently falls back to "Returned to garage"), pass `free` to `BalanceBadge`, and do not render `PaymentForm` for Free, with a short note "A free day has nothing to remit."
- [X] T019 [P] [US2] In `components/dashboard/recent-data-glimpse.tsx` show the Free tag in place of the "Paid" badge for a Free row (label already comes from `dispositionLabels`).
- [X] T020 [P] [US2] In `lib/demo/mode.ts` make the demo data include a Free remittance (due 0, allowance 0, deposit 0, no payments) so demo mode shows and saves Free (FR-013); ensure the demo save path in the daily card handles `free`. Add a unit test that the demo list contains a Free row with due 0 and allowance 0.
- [X] T021 [US2] Confirm by reading, and record in `specs/031-free-disposition/research.md` under R5, that `driver_outstanding_balances`, the monthly summary and report functions, and `lib/reports/report-data.ts` treat a 0-due, 0-paid row as not owed and add ₱0.00 to rental, allowance and deposit; fix any place that assumes a positive due.
- [X] T022 [P] [US2] Add or extend a unit test in `tests/unit/` (report payload or layout; reuse the zero-rental row in `tests/unit/report-golden.test.ts:14`) with a Free day (`rentalCentavos: 0, allowanceCentavos: 0`): it adds nothing to the totals, and assert how a zero-rental day reads in the weekly and monthly layout (driver name shown or blank). Record that result in research.md R5 and confirm it is acceptable for a Free day.
- [X] T023 [P] [US2] Extend `supabase/tests/constraints/470_free_disposition.sql` with `driver_outstanding_balances` and the monthly report reconciliation for a month containing a Free day: the driver owes 0 for it and the report totals skip it.

**Checkpoint**: Free reads correctly on every screen and report.

---

## Phase 5: User Story 3 - Correct a wrongly recorded Free day (Priority: P3)

**Goal**: The owner can reverse a Free record and re-record the day.

**Independent Test**: Reverse a saved Free record from its details page; the card is unrecorded again (quickstart step 6).

- [X] T024 [US3] Check that the reverse action and `ReverseRemittanceForm` in `components/forms/remittance-detail-forms.tsx` need no change for a zero-payment record, and that after reversal the unit's card returns to unrecorded and can be saved as Returned; fix anything that assumes a payment exists.
- [ ] T025 [P] [US3] Add a Playwright step in `tests/e2e/free-disposition.spec.ts` as owner: open the Free record's details, reverse with a reason, return to the Daily view, see the unrecorded card, then save Returned.

**Checkpoint**: all three stories work independently.

---

## Phase 6: Polish and cross-cutting

- [X] T026 [P] Document the Free tag and blocked-field rule in `DESIGN.md` (status badge / tokens section) and the Free rule (rental, allowance and deposit ₱0.00, no payments, label, reversal, reports show ₱0.00) in the Remittances notes of `docs/DEVELOPMENT.md`.
- [ ] T027 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm test:e2e`; fix failures.
- [ ] T028 Run the [quickstart.md](quickstart.md) manual walkthrough at 360 px and desktop, light and dark, on the `:3000` live dev server; record the result at the end of `specs/031-free-disposition/quickstart.md`.

---

## Dependencies and order

- Phase 1 then Phase 2. T002 before T003; T003 and T004 before T005. T006 to T010 are independent of the migrations and of each other.
- **T005 (push) gates anything that runs against the live database**: T015, T016, T025 and T028.
- **US1** needs T006, T007, T009 for code and T005 for its live checks.
- **US2** needs Phase 2; T017 to T020 touch different files and can run in parallel; it does not need US1 code, but testing it needs Free rows, which US1 or T004's fixtures create.
- **US3** needs US1 (a Free record to reverse) and T018.
- Polish last.

## Parallel example

After T003: run T004, T006, T007, T008, T009 and T010 together (separate files). During US2: T017, T018, T019, T020 together.

## Implementation strategy

1. MVP: Phases 1, 2 and 3 (US1). That alone records a free day correctly on the Daily view.
2. Add US2 for the List, details, dashboard, demo and report checks.
3. Add US3 verification, then Polish and the full test run.
