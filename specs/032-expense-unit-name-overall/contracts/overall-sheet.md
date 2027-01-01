# Contract: Overall "All units" sheet

**Trigger**: Download report card on Expenses has a checkbox "Include an overall sheet for all units" (default off). The request is unchanged: `GET /api/expenses/month?month=YYYY-MM`. The workbook file name is unchanged.

**Workbook**: when on, sheet 1 is `All units`, followed by the unchanged per-unit sheets. When off, the workbook is identical to today's.

**Layout** (A4 landscape, Narrow margins, same styles as unit sheets):

1. Title band: `All units  ·  Expenses  ·  {Month Year}`
2. Subtitle band: `{n} expenses  ·  Total {₱}`
3. Section "By unit": header `Unit | Expenses | Amount`; one row per unit in payload order (zero rows included); a `Total` row.
4. Section "By category": header `Category | Expenses | Amount`; the 8 categories in fixed order (Others is one row); a `Total` row.
5. No expenses in the month: both sections still list their rows at 0.00 with a `No expenses for {Month Year}` line.

**Invariants (tested)**: unit Total = category Total = sum of all expense rows (centavos). Unit names that start with "=" are inline text, never formulas.
