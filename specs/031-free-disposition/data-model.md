# Data Model: Free Disposition

## Remittance (`public.remittances`), changed

| Field | Change |
|-------|--------|
| `disposition` (`remittance_disposition`) | Enum gains `free` (values: `returned`, `overnight_overtime`, `free`). |
| `amount_due_centavos` | Column check `> 0` becomes `>= 0`. Set by the database on insert: free 0, overnight 30000, returned 18000. |
| `allowance_centavos` | Set on insert: free 0, otherwise 4000. Still fixed after save. |
| `deposit_centavos` | Unchanged rule (active payments minus allowance). For Free it is 0 - 0 = 0. |

New check `remittances_free_due_check`: `(disposition = 'free') = (amount_due_centavos = 0)`.
A row is Free exactly when its rental is 0.

All other columns, indexes, RLS policies, audit and soft-delete behaviour are unchanged. The unique
"one record per unit per date" and "per driver per date" indexes still apply, so a Free day takes the
date's slot like any record.

## Remittance payment (`public.remittance_payments`), rule only

No column change. Guard: inserting or raising a payment on a remittance whose disposition is `free` is
refused with SQLSTATE `23514` and the message "A free day has nothing to remit. No payment can be recorded."

## Derived values for a Free record

| Value | Result | Source |
|-------|--------|--------|
| Rental due | ₱0.00 | trigger |
| Paid | ₱0.00 | no payments allowed |
| Balance | ₱0.00 (settled) | `due - paid`, existing helpers |
| Allowance / Deposit | ₱0.00 / ₱0.00 | triggers |
| Counts as recorded | yes | a saved row exists |

## State transitions

Unchanged. A saved remittance never changes disposition, date, unit, driver or allowance (the lock trigger);
the owner reverses it (soft delete) and records a replacement.

## Client types

`Disposition = "returned" | "overnight_overtime" | "free"` in `lib/remittances/daily-board.ts`. `dueFor("free") = 0`.
