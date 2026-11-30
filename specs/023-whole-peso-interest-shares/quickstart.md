# Quickstart: Validating Whole-Peso Interest Shares

Run everything through Corepack pnpm. The local Supabase stack is unavailable on this machine, so pgTAP runs against `rolnet-dev` through the rollback wrapper, and only after asking the owner.

## Automated

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
```

Expected: all pass. Unit tests in `tests/unit/sinking-fund-rules.test.ts` cover the examples below.

## Worked examples (unit and pgTAP)

| Fund | Savings | Expected shares | Total |
|---|---|---|---|
| ₱100 | A ₱10, B ₱10, C ₱10 (equal) | A ₱34, B ₱33, C ₱33 (tie order: larger savings, then name) | ₱100 |
| ₱300 | ₱1,000 / ₱2,000 / ₱3,000 | ₱50 / ₱100 / ₱150 | ₱300 |
| ₱100 | A ₱0, B ₱500 | ₱0 / ₱100 | ₱100 |
| ₱100.50 | A ₱10, B ₱10 (equal) | A ₱50.50, B ₱50 (leftover ₱0.50 to the largest saver; tie by name) | ₱100.50 |
| ₱0.50 | A ₱10, B ₱20 | B ₱0.50, A ₱0 | ₱0.50 |
| ₱0 | any | nothing to share, confirm disabled | n/a |

Also assert for random fixtures: total equals the fund exactly, remainder is 0, every share is a multiple of 100 except at most one, and no share is ₱2 or more away from its exact value.

## Database (after approval)

Push the migration, then run the pgTAP suite (including `460_sf_whole_peso_shares.sql` and the existing `440`/`110`) through the rollback wrapper. Expected: all pass; older distributions untouched.

## Manual walkthrough (demo or dev)

1. Open `/sinking-fund` as owner, tick three equal savers, open **Distribute**.
2. Confirm shares have no decimals and "Total shares" equals the available fund.
3. Untick one: shares recalculate and still total the fund.
4. Confirm; open **View history**, open the distribution, and check shares, total, and "Stayed in the fund ₱0.00".
5. Download Excel; check shares match and show no decimals.
6. Open an older (pre-change) distribution; it looks the same as before.
7. Repeat at a 360 px viewport.
