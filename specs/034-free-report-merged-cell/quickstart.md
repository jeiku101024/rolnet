# Quickstart: validate Free day merged cell

1. Record a Free day for a unit (Daily card, disposition Free) and leave the next day unrecorded.
2. Reports: open Monthly (and Weekly) for that unit; preview shows Date, Driver, then one gray merged "FREE" across Rental/Deposit/Allowance; unrecorded day stays blank.
3. Download the .xlsx: same merged cell; totals equal the sum of non-Free days; All-units summary totals unchanged; Yearly unchanged.
4. Print preview: one A4 page, Narrow margins; file opens with no repair warning.
5. A month with no Free days downloads byte-identical to before.
6. Run `corepack pnpm exec vitest run tests/unit/report-layout.test.ts tests/unit/report-golden.test.ts`, then lint and typecheck.
