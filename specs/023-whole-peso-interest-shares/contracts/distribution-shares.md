# Contract: Distribution shares

## Database function (unchanged signature)

`public.sf_distribute_interest(p_date date, p_participants uuid[], p_notes text, p_key uuid, p_expected_total bigint default null) returns uuid`

- Owner only (`require_owner()`), `security definer`, EXECUTE stays granted to `authenticated`.
- Behavior change only: shares follow the whole-peso rule in [data-model.md](../data-model.md).
- Error messages unchanged: "There is no interest to distribute on this date.", "No ticked participant has savings.", "The figures changed. Review them and confirm again." The "too little to share" error can no longer occur once the fund is above ₱0 and someone has savings.
- `p_expected_total` is compared with the new total, which now equals the fund (`available`).
- Audit event keeps the same keys (`participants`, `total_centavos`, `remainder_centavos`, `shares`).

## Server action

`distributeInterest` in `app/actions/sinking-fund.ts`: no argument or result change. The result's `remainderCentavos` is now 0 for new distributions.

## TypeScript helper

`proportionalShares(availableCentavos, participants: { id; name; savingsCentavos }[])` returns `{ shares: Map<id, centavos>, total, overall, remainder }`. Same result shape as before; `name` is new and used only for tie-breaking.

## UI contract

- Distribute pop-up: each ticked row, "Total shares", and the confirm button amount use `formatWholePesos` when the value is a multiple of 100, else `formatPesos`; "₱X stays in the fund." appears only when `remainder > 0` (never for new distributions).
- Distribution details and Excel: same per-value rule, so old distributions with centavo shares read unchanged and the rare centavo share is never hidden.
