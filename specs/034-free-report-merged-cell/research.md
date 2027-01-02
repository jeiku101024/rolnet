# Research: Free day merged cell

- **R1 Detection** — Decision: a remittance is Free when `rentalCentavos === 0`. Rationale: `remittances_free_due_check` makes `(disposition='free') = (amount_due_centavos=0)`, and `report-data.ts` already passes `amount_due_centavos`. Alternatives: add a `disposition` field to `ReportRemittance` (extra plumbing, no benefit); query change (rejected).
- **R2 Row shape** — Decision: Free row = `[date, driver, FREE(C), FREE-styled blank D, E]` plus merge `C{r}:E{r}` where r = `rows.length + 1` at build time. D and E carry the same style so the merge fills uniformly in every viewer. The `C-E` deposit formula is omitted.
- **R3 Totals** — Decision: keep `SUM(C..:C..)` subtotal formulas; SUM ignores text, so subtotal, GRAND TOTAL and All-units summary links are unchanged. Cached values unchanged (Free adds 0).
- **R4 Style** — Decision: new named style `freeMerged` in `styleDefs`: light gray fill, dark text, bold, centered, same bottom border as data rows. Colors are workbook data, not UI tokens.
- **R5 Preview** — Decision: `sheet-preview.ts` already maps same-row merges to `colSpan`; extend align to `"center"` and add tone `"free"`; component renders the free tone with existing muted tokens (`bg-muted text-foreground`). No new hex or arbitrary sizes.
- **R6 Tests** — Decision: the golden fixture holds a zero-rental sample row that would now merge; change that sample's rental to non-zero so the hash stays identical, never regenerate the fixture. Add layout tests (merge refs, text, totals parity, unrecorded days plain, Weekly and Monthly, Yearly unchanged) and a preview test.
- **R7 Out of scope** — Yearly sheet, All-units summary, List view, bulk-marking Jan 1.
