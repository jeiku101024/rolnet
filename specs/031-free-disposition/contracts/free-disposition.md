# Contract: Free Disposition

## Daily card (UI)

| State | Rental row | Payment received | Allowance / Deposit | Save |
|-------|-----------|------------------|---------------------|------|
| Disposition Returned | ₱180.00 | editable | ₱40.00 / computed | as today |
| Disposition Overnight / overtime | ₱300.00 | editable | ₱40.00 / computed | as today |
| Disposition **Free** (unsaved) | green `Free` tag, replaces the amount | disabled, muted, helper text "Nothing to remit on a free day."; value cleared | ₱0.00 / ₱0.00 | saves with no payment |
| Saved Free (locked) | green `Free` tag | disabled | ₱0.00 / ₱0.00 | none; "Nothing owed" and the "Saved" lock replace the balance badge (no second Free tag) |

- Dropdown order: Returned, Overnight / overtime, Free.
- The tag is a `status-badge` chip using `bg-ok-soft text-ok` (no new color), legible at 360 px without wrapping the Rental row.
- Switching away from Free restores the normal rental, editable field and ₱40.00 allowance.

## Server actions

- `saveDailyRemittance({ ..., disposition: "free", paymentCentavos? })`: `disposition` accepts `"free"`. For Free, a
  `paymentCentavos` greater than 0 returns `{ ok: false, code: "INVALID_INPUT", message: "A free day has nothing to remit." }`.
  Result shape unchanged: `{ id, updatedAt, depositCentavos, receivedCentavos: 0, partial: null }`.
- `recordPayment` against a Free remittance fails with the database message (mapped through the existing error path).
- `editDailyRemittance`: unchanged; target payment is 0 for Free.

## Database

- `insert into remittances (..., disposition = 'free')` yields `amount_due_centavos = 0`, `allowance_centavos = 0`, `deposit_centavos = 0`.
- Any update that would make a Free row's due non-zero, or a non-Free row's due zero, violates `remittances_free_due_check` (23514).
- `insert into remittance_payments` for a Free remittance raises 23514 (message above).

## Labels

`dispositionLabels.free = "Free"` (List filter, search, dashboard "recent", List row). Detail page description reads "Free".
