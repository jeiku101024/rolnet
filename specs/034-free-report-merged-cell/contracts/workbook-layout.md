# Contract: Free row in Monthly / Weekly sheets

| Column | Normal day | Free day |
|---|---|---|
| A Date | date | date |
| B Driver | name | name |
| C:E | Rental, Deposit (`=C-E`), Allowance | one merged cell `C:E`, text `FREE`, centered, light gray fill, dark bold text |

- Merge ref per Free day: `C{r}:E{r}`.
- Unrecorded days: blank, no merge. Subtotal/GRAND TOTAL formulas and All-units links unchanged.
- Preview mirrors the file: same merged cell, centered, gray.
- No Free days in range → output identical to before this feature.
