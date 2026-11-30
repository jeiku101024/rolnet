# Research: Whole-Peso Interest Shares

## R1. Rounding method

- **Decision**: Largest-remainder (Hamilton) method in whole pesos. Let `P = floor(fund / 100)` pesos, `S` = ticked participants' total savings, `s_i` each savings. Quota numerator `q_i = P × s_i`. Base share `b_i = floor(q_i / S)`; fraction `f_i = q_i mod S` (exact integers). Unassigned pesos `R = P − Σ b_i`. Give +1 peso to the `R` participants with the largest `f_i`; ties by larger `s_i`, then name ascending, then id ascending. Names compare by plain character code (SQL `collate "C"`, TypeScript `<` on strings) so the pop-up and the database always pick the same people (spec FR-013); `localeCompare` and the database default collation are not used.
- **Rationale**: It is the standard way to round parts so they sum to the whole, never moves a share by ₱1 or more from its exact value, and is deterministic. All arithmetic is integer (SQL `numeric`/`bigint`, TS `BigInt`), satisfying the integer-centavos rule.
- **Alternatives**: Plain rounding of each share (can miss the total by a few pesos); give all leftover pesos to the largest saver (unfair to others, client called unequal treatment unfair); random assignment (not repeatable).

## R2. Participants with no savings

- **Decision**: `f_i = 0` for `s_i = 0`, and `R` is always less than the count of participants with `f_i > 0` (since `Σ f_i = R × S`, each `f_i < S`), so zero-savings participants are never reached. Excluded explicitly anyway as a safeguard.
- **Rationale**: Matches 016 "No savings, no share".

## R3. Funds that hold centavos

- **Decision** (owner choice, clarify 2026-11-30): Run the whole-peso rule on `P = floor(fund / 100)`, then add the leftover `fund mod 100` centavos to the share of the participant with the largest savings (ties: name ascending, then id). Total shared = the whole fund, so `remainder_centavos = 0` for new distributions. Existing constraints (`remainder = available − total`, `≥ 0`) already hold; no schema change.
- **Rationale**: The client needs shares to equal the total interest. The fund is normally whole pesos (loan principal in ₱100 steps at 5%), so a centavo share is rare; it can only occur when an edited interest part creates centavos.
- **Alternatives**: Leave the leftover in the fund (breaks "total equals interest"); block Distribute until the fund is whole pesos (can stall the year-end close).

## R4. Migration shape

- **Decision**: A new migration does `create or replace function public.sf_distribute_interest(date, uuid[], text, uuid, bigint)` with the same signature, so existing grants persist and the app call in `app/actions/sinking-fund.ts` is unchanged. The share loop is computed once into a temp-free array/CTE and reused for the total check and the inserts so both agree.
- **Rationale**: Project rule: never edit a pushed migration. Write the SQL with a function replacer or file copy, never `String.replace` with `$$` (known pitfall).
- **Alternatives**: A separate helper function `sf_whole_peso_shares(...)`: rejected (new function needs grants analysis; one inline CTE is enough).

## R5. Display without decimals

- **Decision**: Add `formatWholePesos(centavos)` to `lib/money/centavos.ts` (the only place money is formatted). Use it for a share, total shares, and the distributed amount when the value is a multiple of 100; the rare leftover-centavo share and any total containing it keep `formatPesos` so centavos are never hidden. Distributions made before this change (legacy centavo shares) keep `formatPesos`, so they read unchanged (spec FR-010).
- **Rationale**: Per-row detection (`share % 100 === 0`) needs no stored flag and cannot mislabel an old distribution whose shares happen to be whole.
- **Alternatives**: A flag column (schema change, not needed).

## R6. Preview equals confirmation

- **Decision**: The pop-up already sends the previewed total as `p_expected_total`; the server recomputes with the same algorithm and refuses on mismatch. With the exact-total rule the total equals `P × 100` regardless of ties, so a mismatch occurs only when savings or the fund changed, which is the intended signal. Individual tie order still matches because both sides use the same order keys (name from `sf_participants`, same as the pop-up list).
- **Rationale**: Keeps FR-007 and FR-008 without changing the action's arguments.
