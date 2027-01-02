# Data Model: Free day merged cell

No schema, enum, RLS or type change. Free is already stored as `remittances.disposition = 'free'` with
`amount_due_centavos = 0` (feature 031). Reports derive "Free day" from `rentalCentavos === 0`.

Sheet model additions (in memory only): a Free row is `Row.cells = [date, driver, {v:"FREE", s:"freeMerged"}, {v:null, s:"freeMerged"}, {v:null, s:"freeMerged"}]` and the sheet's `merges` gains `C{row}:E{row}`.
