# Data Model: Unit Name on Expenses and Overall Monthly Expenses Download

No table, column, enum, constraint, policy or function changes.

## Existing data used

- **units**: `name` (required, 1 to 40), `body_number`, `plate_number`, `archived`. Read through the caller's session, as today.
- **expenses**: `unit_id`, `category` (enum, 8 values), `amount_centavos` (bigint). Unchanged.

## Derived shapes (TypeScript only)

- `ExpenseUnitOption` gains `name: string`. `EditableExpense.units` gains `name`.
- `unitLabel({ name, body_number, plate_number }) -> "ROLNET-1 · Body 0607 · TRB 4137"` (pure).
- `OverallSheetInput` = the existing `ExpensesMonthPayload`. Derived:
  - `unitTotals[]`: `{ unitName, totalCentavos }` in payload order (every unit in `payload.units`, zero allowed).
  - `categoryTotals[8]`: `{ category, label, totalCentavos }` in `expenseCategoryOptions` order.
  - `grandCentavos`: sum of `unitTotals`; invariant: equals the sum of `categoryTotals` and the sum of `payload.expenses` (an expense whose unit is not in `payload.units` cannot occur: the loader includes archived units that have expenses).
