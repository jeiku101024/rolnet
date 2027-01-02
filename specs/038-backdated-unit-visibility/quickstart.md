# Quickstart: Validating Unit "In Service From"

Prerequisites: dev branch checked out on `038-backdated-unit-visibility`; migration pushed to `rolnet-dev` (ask first; local Supabase is unavailable). Commands run through Corepack pnpm.

## Automated

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
```

Database (against `rolnet-dev` via the rollback wrapper, per project practice): run `supabase/tests/constraints/490_unit_in_service_from.sql` and `supabase/tests/rls/280_unit_in_service_from_rls.sql`, then the full pgTAP suite (the replaced trigger functions touch assignments and remittances).

## Manual walkthrough (phone width 360 px, then desktop)

1. Open Units. Every existing unit shows "In service from" equal to the day it was added.
2. Open Remittances, Daily view, yesterday (Jan 1): "No units in service on this date. Earliest unit starts on Jan 2, 2027."
3. Units, "Set all start dates", pick Jan 1. Preview says all units will change. Apply. Toast "N units updated".
4. Back to Remittances on Jan 1: every unit has a card and "N of M recorded" counts them. Dec 31 still shows the empty state.
5. Assign a driver and record a remittance on Jan 1. Both save.
6. Edit one unit to start Jan 3 while it has a Jan 1 record: refused, "already has a record on Jan 1, 2027."
7. Edit a unit to start tomorrow: refused, "can't start in the future."
8. Audit History: each change shows old and new "in service from".
9. Add a new unit: field pre-filled with today; pick Jan 1; it shows on Jan 1.
10. Sign in as staff: no bulk button, no edit field.

Expected results are mapped to FR-001 to FR-011 and SC-001 to SC-005 in the spec.
