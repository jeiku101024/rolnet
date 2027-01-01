# Research: Unit Name on Expenses and Overall Monthly Expenses Download

**R1. Where does the unit name come from?** `units.name` (required, max 40, shown on the Units page as "Unit name", e.g. ROLNET-1). The expenses page already selects it in the list query (`units(body_number, plate_number, name)`); only the dropdown query (`id, body_number, plate_number, archived`) lacks it. Decision: select `name` there too; no schema change. Alternatives: a new nickname field (rejected by the clarification).

**R2. Display format.** Decision: `ROLNET-1 · Body 0607 · TRB 4137` in the dropdown and filter (archived: `… (archived)`). In the list, the Unit cell shows the name as the link/label with `Body 0607` as a smaller muted second line, so the 360 px table row stays narrow. A single helper `unitLabel()` keeps the three places identical. Alternatives: name only (loses the body number the owner also uses), a wide single line in the table (overflows on phones).

**R3. List search.** `findRelatedIds` matches one column per related link and merges ids by foreign key (`lib/pagination/search-filter.ts`), so adding a second `unit_id` link on `units.name` to the expenses spec makes both body number and name searchable with no engine change. The demo branch of the page builds its own text: add the name there.

**R4. Where the overall sheet is built.** The route `GET /api/expenses/month` already returns every non-archived unit plus archived units with expenses that month, and every expense row. The workbook is built in the browser for CPU reasons (feature 019). Decision: build the overall sheet in the browser from the same payload; no route, payload or query-string change. Alternative: a server `overall=1` parameter (rejected: adds surface area for no benefit).

**R5. Workbook placement and name.** Decision: the sheet is named `All units`, placed first, and only added when the checkbox is on. `sheetNames()` already reserves "all units" and renames a unit called that to "All units (unit)", so there is no collision to handle. The per-unit sheets are unchanged (FR-011).

**R6. Category breakdown.** Group by the `expense_category` enum (7 main categories + Others), not by typed Others names, so rows are stable and comparable across months. Always list all 8 rows (zero shown as 0.00) so the layout does not shift month to month. Labels come from `expenseCategoryLabels`.

**R7. Totals.** Sums are integer centavos; cells are written in pesos as in the existing sheets. Unit totals and category totals are live `SUM` formulas where the cell range is contiguous; the grand total is a formula over the unit totals, and a check row "Category total" confirms the category sum equals it. Values are also stored so viewers without a calc engine show numbers.

**R8. Option default.** Unchecked, so today's download is unchanged (FR-011). The form keeps the choice on a retry like its month/year fields (`keepValues: true` already set).

**R9. Other places showing a unit.** The delete confirmation shows `Body X`; it gets the name for consistency (FR-001/003 spirit; low cost). Remittances, dashboard, documents are out of scope (spec Assumptions).
