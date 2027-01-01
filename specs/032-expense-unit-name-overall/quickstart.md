# Quickstart: validating feature 032

Prerequisites: `corepack pnpm install`; demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) or the `rolnet-dev` project. No migration to run.

1. `corepack pnpm dev`, sign in, open **Expenses**.
2. **Add expense**: each Unit option reads `ROLNET-1 · Body 0607 · TRB 4137`. Save one and confirm it lands on that unit.
3. **List**: the Unit column shows `ROLNET-1` with `Body 0607` underneath; tapping it opens the unit (owner). The Unit filter options show the name.
4. **Search** `ROLNET-1`, then `0607`: the same unit's rows remain for both.
5. **Edit** an expense on an archived unit: its option shows the name and `(archived)`.
6. **Download report**: leave the box unchecked, download: same per-unit sheets as before. Check the box, download: sheet `All units` first, unit total = category total = sum of the unit sheets' totals.
7. Pick a month with no expenses with the box checked: the download succeeds with 0.00 totals.
8. Repeat 2 to 6 at a 360 px viewport: no horizontal page scroll.

Automated: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e -- expenses-unit-name-overall`.
