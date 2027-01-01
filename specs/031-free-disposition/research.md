# Research: Free Disposition

No `NEEDS CLARIFICATION` remained after `/speckit-clarify`. These are the design decisions, each checked
against the current code.

## R1. How to add the enum value

- **Decision**: Two migrations. `20270101000100_remittance_disposition_free_enum.sql` only runs
  `alter type public.remittance_disposition add value if not exists 'free'`. `20270101000200_free_disposition_rules.sql` uses it.
- **Rationale**: A new enum value can't be used in the transaction that adds it. The repo already does this
  (`20261114000100_sf_cycle_close_enum.sql`, then the rules in migration 2).
- **Alternatives**: One migration with the value cast to text (`disposition::text = 'free'`): works but hides the
  constraint from readers and is fragile. Converting the enum to text: much larger change, rejected.

## R2. Rental of ₱0.00 vs the `> 0` check

- **Decision**: Replace `remittances.amount_due_centavos > 0` with `>= 0` and add
  `remittances_free_due_check`: `(disposition = 'free') = (amount_due_centavos = 0)`.
- **Rationale**: The original column check (`20261019003000`) forbids 0. The paired check means only Free may have
  a zero rental and every Free row must, so a bad client can't store a Free row that owes money.
- **Alternatives**: `amount_due > 0 or disposition = 'free'`: allows a Free row with a positive due. Rejected.

## R3. Where the due and allowance are set

- **Decision**: `validate_remittance()` (insert-only, latest version in `20261101000300`) sets
  `amount_due_centavos` from the disposition: 0 for free, 30000 overnight, 18000 otherwise. `remittances_set_deposit()`
  (latest in `20261103000300`, trigger `remittances_zz_set_deposit`) sets `allowance_centavos` to 0 for free on insert.
  Both replaced with `create or replace`, copying the latest body and changing only those lines.
- **Rationale**: The due is already recalculated by the database and the client value "only satisfies the column".
  The deposit formula (`active payments - allowance`) gives 0 - 0 = 0 for Free with no change.
- **Alternatives**: Read allowance from a helper: not allowed, the trigger runs as the caller with no EXECUTE on
  new functions (same reason the rate is inlined today).

## R4. Refusing a payment on a Free remittance

- **Decision**: In `validate_remittance_payment()` (latest in `20261031000200`) select the disposition with the
  due and raise `23514` "A free day has nothing to remit. No payment can be recorded." before the over-rental test.
  The guard keeps the unapproved-user early return.
- **Rationale**: With due 0 the existing rule would already refuse, but with the message "can't exceed the rental of
  ₱0.00", which a non-technical user can't act on. The payment insert path is the single place every client
  (Daily card, details page, API) passes through.
- **Alternatives**: Rely on the over-rental rule: rejected for the message only. A UI-only block: not a guarantee.

## R5. Balances, reports and the driver list need no logic change

- **Decision**: Leave `driver_outstanding_balances`, the monthly summary/report functions, `remittanceTotals()`,
  and `BalanceBadge`'s logic alone (it only gains a `free` prop, R6).
- **Rationale**: Each computes owing as `amount_due - paid` (or `amount_due > paid`), so 0 - 0 is not owed. The Excel
  reports carry no disposition (`lib/reports/report-data.ts` sends date, rental, allowance and driver), so a Free day is a ₱0.00 rental day there; they sum `amount_due_centavos` and `allowance_centavos` (0 and 0 for Free), so rental, allowance and deposit
  add nothing. Verified with grep: no code divides by the due, so no divide-by-zero. The one visible wording point is the
  badge: a Free record shows "Paid" today. The Free card and List row show a "Free" tag in place, so "Paid" is
  not shown for a Free record (see R6).
- **Alternatives**: Adding Free branches to each SQL function: more surface, no behaviour gain.

## R6. The green tag

- **Decision**: A new `FreeTag` (`components/remittances/free-tag.tsx`) renders
  `<span className="status-badge bg-ok-soft text-ok">Free</span>`, the same `status-badge` class the Primary tag
  uses with the existing `--token-ok` / `--token-ok-soft` pair (`#246b4a` on `#e7f3ec`, dark theme values already
  defined). The List row and saved card use it where they would show "Paid".
- **Rationale**: The user asked for the Primary tag's look in shades of green. The ok pair is already in the
  design system, contrast-checked for the dark and light themes, and sits beside the navy/yellow brand. No new
  color is introduced, as `DESIGN.md` requires.
- **Alternatives**: A new green token: rejected (no new colors). `StatusBadge tone="success"`: adds a check icon
  and is the "Paid" look, which would confuse the two states.

## R7. Files that carry the disposition list

- **Decision**: Update `Disposition` in `lib/remittances/daily-board.ts`, the three Zod enums
  (`lib/validation/remittances.ts` twice, `lib/domain/resource-config.ts`), `dispositionLabels` in
  `lib/pagination/search-specs.ts`, the inline ternaries in `app/actions/remittances.ts` (two inserts),
  the detail page description, the List row label, and the demo data. `types/database.ts` has no
  remittance enum text, so nothing to add there.
- **Rationale**: Found by grep for `overnight_overtime`, `"returned"`, `18000` and `30000`.
  `dispositionLabels` also feeds the List filter options, search, and the dashboard "recent" row, so one edit covers
  FR-008 for those.
- **Alternatives**: Centralise into one config: small win but touches more code; a single `dueFor()` is reused
  instead of the two duplicated ternaries.

## R8. Daily card behaviour

- **Decision**: In `daily-card.tsx`: add `<option value="free">Free</option>`; when `disposition === "free"`
  render the `FreeTag` in the Rental row, render Payment received as disabled with a blocked style, clear the
  payment state on selecting Free, and show allowance and deposit as ₱0.00. Saving Free sends `paymentCentavos: 0`;
  `saveDailyRemittance` already skips the payment insert when the amount is 0.
- **Blocked look**: reuse the disabled Input styling, plus `bg-muted` and a short helper text ("Nothing to
  remit on a free day.") so the blocked state is clear without relying on color. Input keeps `aria-disabled`
  through the native `disabled` attribute.
- **`dirty` rule**: a card with Free selected counts as unsaved changes, like any non-Returned choice.
- **Alternatives**: `readOnly` instead of `disabled`: still focusable, rejected since the user asked for blocked.

## R9. Server action rule

- **Decision**: `saveDailyRemittance` ignores any payment when the disposition is Free and rejects a payment
  > 0 with a plain message; `recordPayment` relies on the database guard (R4) and maps its message through the existing
  error path. `editDailyRemittance` needs nothing (a Free card's payment input is disabled and its target is 0).
- **Rationale**: Defence in depth, with the database as the guarantee (constitution III).

## R10. Tests and where they run

- **Decision**: Unit tests for `dueFor`, the board, the card (tag, blocked input, clearing, switching back),
  validation and labels. One pgTAP file, `470_free_disposition.sql`, covering the enum, the constraint, the
  due and allowance, the payment guard, and the Daily save path. One Playwright spec at 360 px.
- **Rationale**: The repo's rules say a task is done only when lint, typecheck and tests pass, plus
  `supabase test db` when the schema changes. pgTAP runs against `rolnet-dev` via the rollback wrapper; it must not
  run without asking.
