# Quickstart: Validate Free Disposition

## Prerequisites

- Corepack pnpm installed; `.env.local` pointing at `rolnet-dev`, or `NEXT_PUBLIC_DEMO_MODE=true` for demo mode.
- Both feature migrations pushed to `rolnet-dev` (ask before pushing; there is no local Supabase).

## Automated

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
```

pgTAP (`supabase/tests/constraints/470_free_disposition.sql`) runs against `rolnet-dev` through the rollback wrapper; ask first.

## Manual walkthrough (phone width 360 px, then desktop)

1. Open `/remittances` (Daily view) on a unit with an assigned driver and no record.
2. Choose Disposition **Free**. Expect: Rental becomes a green "Free" tag; Payment received is greyed and not focusable;
   Allowance ₱0.00 and Deposit ₱0.00.
3. Type nothing, press **Save remittance**. Expect: saved, locked card with the Free tag, no "Owes" or "Paid" badge, and the
   "N of M recorded" count goes up by one; the received total does not change.
4. Before saving another card: pick Free, then switch to Returned. Expect ₱180.00, editable payment, ₱40.00 allowance.
5. Open List view. Expect the row to read Free with ₱0.00 rental, paid, balance, allowance and deposit.
6. As owner open the record details. Expect description "Free", no payment form, and Reverse still works; after reversing, the card is unrecorded.
7. Download a weekly report for the date. Expect ₱0.00 for that day and no shortfall.
8. Try the same as a staff account: Free is selectable and saves.
9. Dark theme: the tag stays readable.
