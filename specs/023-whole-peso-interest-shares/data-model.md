# Data Model: Whole-Peso Interest Shares

No table, column, view, or enum changes. Types in `types/database.ts` stay as they are.

## Existing entities (as used here)

| Entity | Fields that matter | Change |
|---|---|---|
| `sf_distributions` | `available_before_centavos`, `total_distributed_centavos`, `remainder_centavos`, `participant_count` | New distributions: `total_distributed_centavos` equals `available_before_centavos`; `remainder_centavos` is 0 |
| `sf_distribution_participants` | `savings_before_centavos`, `share_centavos`, `ended_total_centavos` | New rows: `share_centavos` is a multiple of 100, except the largest saver's share when the fund had centavos |
| `sf_transactions` (`interest_share`) | `amount_centavos` | Same as the share row |

Existing constraints keep holding: `remainder = available − total`, `remainder ≥ 0`, `ended = savings_before + share`.

## Calculation (pure, mirrored in SQL and TypeScript)

Inputs: `available` (centavos), ticked participants `{id, name, savings}`.

1. `P = floor(available / 100)`; `S = Σ max(savings, 0)`. If `P = 0` or `S = 0`: all shares 0.
2. For each participant: `q = P × savings`, `base = q div S`, `frac = q mod S`.
3. `R = P − Σ base`.
4. Order participants with `savings > 0` by `frac` desc, `savings` desc, `name` asc, `id` asc; the first `R` get `base + 1`.
5. `share_centavos = (base [+ 1]) × 100`.
6. Leftover `L = available − P × 100` (0 to 99 centavos) is added to the share of the participant with the largest savings (ties: `name` asc, `id` asc).
7. `total = Σ share = available`; `remainder = 0`.

Invariants: `total = available` when `S > 0`; every share is a multiple of 100 except the one that received `L > 0`; every share is within ₱1 of its exact value `available × savings ÷ S`, except possibly the leftover-centavo share, which is within ₱2.
