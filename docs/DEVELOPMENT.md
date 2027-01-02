# ROLNET Development Guide

ROLNET is a mobile-first tricycle fleet management application for one fleet owner and staff. It covers units, daily driver assignments, daily remittances, expenses (including parts and tires), mileage, documents, dashboard alerts, audit history, and Weekly, Monthly and Yearly Excel (.xlsx) reports.

## Quick start

Requirements: Node.js 24 LTS, Corepack/pnpm 12, Git, a Supabase project for backend mode, and Docker or Podman with a Linux VM backend for local Supabase integration tests.

Install:

    corepack enable
    corepack pnpm install

## Demo mode (no backend)

Demo mode lets another laptop review the complete UI without Docker, Supabase, Auth, Postgres, or Storage. Data is deterministic and in-memory; changes are not persisted.

Create .env.local with:

    NEXT_PUBLIC_DEMO_MODE=true
    DEMO_MASTER_EMAIL=owner@demo.local
    DEMO_MASTER_PASSWORD=demo1234

Start with:

    corepack pnpm dev

Open http://localhost:3000/login and use owner@demo.local / demo1234.

Demo mode exposes owner navigation and sample records for units, drivers, expenses, remittances, documents, dashboard, reports, and audit history. It is strictly for local UI review.

## Dockerized development

The repository includes Dockerfile, docker-compose.yml, .dockerignore, and .env.docker.example.

Start a portable demo container:

    Copy-Item .env.docker.example .env.docker
    docker compose up --build

Then open http://localhost:3000/login. The compose service runs Node 24, installs pinned pnpm dependencies, and starts Next.js with source/dependency volumes for live development.

Build/run a production-like image:

    docker build --target runner -t rolnet:local .
    docker run --rm -p 3000:3000 --env-file .env.docker rolnet:local

Podman users can use the equivalent compose command after starting a Podman Linux machine. On Windows, Podman still needs WSL2 or another approved Linux VM provider.

## Backend mode

Copy .env.example to .env.local and set:

    NEXT_PUBLIC_DEMO_MODE=false
    NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
    NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

Never commit .env.local or expose a service-role key through NEXT_PUBLIC_*.

With Docker or compatible Podman:

    corepack pnpm exec supabase start
    corepack pnpm exec supabase db reset
    corepack pnpm exec supabase gen types --lang typescript --local
    corepack pnpm exec supabase test db

All schema, RLS, Storage policies, triggers, and query functions belong in supabase/migrations/. Manual dashboard schema edits are prohibited.

## Tech stack

| Area | Technology |
|---|---|
| App | Next.js 16.4 App Router, React 19.3.1, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui, class-variance-authority, lucide-react |
| Forms | React Hook Form and Zod |
| Backend | Supabase Auth, PostgreSQL, RLS, private Storage |
| Deployment | Cloudflare Workers through vinext and Wrangler |
| Tests | Vitest, Testing Library, Playwright, pgTAP |
| Package manager | pnpm 12 through Corepack |

## Useful commands

    corepack pnpm dev
    corepack pnpm dev:vinext
    corepack pnpm lint
    corepack pnpm typecheck
    corepack pnpm test
    corepack pnpm test:e2e
    corepack pnpm check
    corepack pnpm build:vinext

## Repository structure

    app/                  Next.js routes, actions, and route handlers
    components/           shadcn/ui and feature components
    lib/                  auth, Supabase, validation, money, uploads, reports
    supabase/migrations/  ordered SQL schema/RLS/Storage/query changes
    supabase/tests/       pgTAP constraint and RLS tests
    tests/                Vitest and Playwright tests
    specs/                constitution, spec, plan, tasks, validations
    docs/                 handoff and operations documentation

## Business/data rules

- Money is always integer centavos; display formatting is presentation-only.
- Returned remittance is 18,000 centavos; overnight/overtime is 30,000 centavos total. The screens
  call this amount the **Rental** (formerly "Due").
- Remittance financials (feature 009): every remittance stores an **Allowance** of ₱40
  (`allowance_centavos = 4000`), fixed when it is saved, and a **Deposit** = paid − allowance
  (`deposit_centavos`, may be negative). The database keeps the deposit in step with the payments
  (triggers `remittances_zz_set_deposit`, named to fire after `remittances_validate`, and
  `remittance_payments_sync_deposit`), so it is correct for every entry path. Feature 014 briefly made it
  rental − allowance; migration `20261103000300_restore_payments_deposit_rule.sql` restored paid − allowance.
  The report workbooks still write Deposit as the formula Rental − Allowance (the client's mocks), so a
  report's Deposit can differ from the app's for a record that was not paid in full. A payment can't take a remittance's total above its rental; the database rejects
  it with "Payment can't exceed the rental of ₱X. At most ₱Y more can be recorded." There is no
  credit. Records that were already overpaid before this rule keep their payments, show "Paid", and
  accept no new payment.
- Remittances (feature 008, updated by feature 010): Daily view (`/remittances`, optional
  `?date=YYYY-MM-DD`, never after today) is where remittances are recorded and corrected, one card per
  non-archived unit; List view (`/remittances?view=list`) is the read-only history, newest first.
  Each card shows the unit's saved daily assignment for the date, tagged Primary or Backup from the
  driver record; a saved record keeps the driver it was saved under. A unit with no assignment shows
  "Assign driver", linking to `/units?view=daily&date=…`, and can't be saved until one exists. A unit
  In repair or Retired on the date is a grayed-out blocked card, left out of "N of M recorded" and
  the received total; a record saved before the status change still shows. Archived units are hidden
  on every date, but their records stay in List view and reports. The database refuses a new
  remittance without a matching daily assignment (`validate_remittance`).
- Free disposition (feature 031): a third disposition, Free, for a day the driver has nothing to remit. The database
  stores rental 0, allowance 0 and deposit 0 (`remittances_free_due_check`: a row is Free exactly when its rental is 0)
  and refuses any payment against it ("A free day has nothing to remit."). The Daily card shows a green Free tag in place
  of the rental and blocks Payment received; the List view, details page and dashboard show the tag instead of Paid or
  Owes. Owner and staff can both choose it, and the owner reverses a wrong one like any record. Reports carry no disposition; a
  zero rental marks a Free day (feature 034), which the Monthly and Weekly sheets and the preview show as one merged,
  centered, light gray "FREE" cell across Rental, Deposit and Allowance (totals unchanged).
- Payments entered from a Daily view card are dated on the card's date (now for today, noon in the
  fleet timezone for a past date), so monthly totals count them on that date. A saved record's
  disposition never changes (the owner reverses it on its details page); raising the payment adds the
  difference, and only the owner can lower it, which voids the earlier payments with a reason and
  records the new total.
- Reports (feature 014, moved in feature 019: there is no Reports page; the owner opens the workbook button at the end of the Remittances toolbar, in Daily and List view, and `/reports` redirects to `/remittances`) download Weekly (Monday to Sunday of any date), Monthly
  and Yearly .xlsx workbooks for **all units** (an "All units" summary sheet, then one sheet per unit in
  natural name order: rolnet-2 before rolnet-10) or a **single unit** (that unit's sheet only). Every
  non-archived unit gets a sheet; an archived unit only when it has a remittance or expense in the
  period. Files are named `rolnet-{weekly|monthly|yearly}-{period}-{all-units|unit}.xlsx`. They follow
  the client's six mock workbooks (`specs/014-reports-xlsx-downloads/reference/`), with live formulas and
  cached values, and print on one A4 page with Narrow margins.
  - The server only reads data: `GET /api/reports/{weekly|monthly|yearly}` returns JSON (units plus
    amounts in centavos) and `GET /api/reports/units` lists the units for the Single unit dropdown. The
    **browser builds the .xlsx** (`lib/reports/report-payload.ts`, loaded on first Download), because the
    free Workers plan's 10 ms CPU limit is far below what a 100-unit workbook needs (research R4). The
    writer is `lib/reports/xlsx.ts` with `zip.ts`, `report-layout.ts` and `summary-sheet.ts`; there is no
    spreadsheet package. The yearly report reads the `report_unit_month_totals()` SQL function.
  - `tests/unit/report-mocks.test.ts` compares generated workbooks with the six mocks (styles, formulas,
    widths, heights, panes, links, print setup). `tests/fixtures/reports/mock-data.json` is rebuilt from
    the mocks with `UPDATE_MOCK_DATA=1 corepack pnpm exec vitest run tests/unit/report-mock-data.test.ts`.
  - The old monthly CSV download is gone; the `monthly_report` SQL function and its pgTAP tests remain in
    the database but the app no longer calls it.
- Page downloads (feature 019): each page has a workbook icon button at the end of its content toolbar that opens a
  download overlay (`components/reports/download-report-button.tsx`). Remittances holds the report card above.
  **Sinking fund** (owner only) downloads the monthly standings, `rolnet-sinking-fund-standings-YYYY-MM.xlsx`, from
  `GET /api/sinking-fund/standings?month=YYYY-MM` (built on the server; figures come from the owner-only database
  function `sf_standings(date)`, as of the month's last day or today). **Expenses** (any approved user) downloads
  `rolnet-expenses-YYYY-MM.xlsx`, one sheet per unit, from `GET /api/expenses/month?month=YYYY-MM` (JSON; the browser
  builds the workbook). The year-end distribution download keeps its own button in the distribution details.
  New workbooks print on A4 with Narrow margins, one page wide (standings portrait, expenses landscape).
- Report preview (feature 029): every download card and the distribution details offer **Preview** before the file. The preview
  renders the same `SheetModel`s the .xlsx writer reads (`lib/reports/sheet-preview.ts`, `components/reports/report-preview.tsx`),
  formatted by each cell's number format, so it cannot disagree with the file. Remittances and Expenses reuse their JSON routes and
  build the sheets in the browser; the two server-built downloads accept `?view=json`
  (`/api/sinking-fund/standings?month=YYYY-MM&view=json`, `/api/sinking-fund/distributions/{id}/xlsx?view=json`) and return
  `{ fileName, preparedAt, sheets }` behind the same owner-only check. A preview writes and records nothing; Download from the
  preview rebuilds the file from the latest data. It shows contents, not the printed layout.
- Business rows have timestamps, actor IDs, and soft deletion.
- Driver profile license expiry must match the current license document. Uploading, renewing,
  reverting, restoring or bringing back a license sets the profile date in the same transaction
  (feature 013); removing the only license keeps the profile date.
- Receipts target 300 KB and hard-limit at 500 KB; documents hard-limit at 5 MB.
- Document status uses the fleet timezone and three tiers everywhere (feature 013): Expired (before
  today), Due within 7 days (today through 7 days ahead), Valid (`lib/documents/status.ts`). The
  dashboard's expiring-documents panel and `expiring_documents()` cover 7 days.
- Drivers are Active or Inactive; units are Active, In repair or Retired. Only the owner changes a
  status. Inactive drivers and In repair or Retired units have locked details (enforced in the
  database); daily operations, mileage, documents and license renewals still work for them.
- Each unit has a name (for example `ROLNET-1`) alongside its body number: 1–40 characters, unique
  among non-deleted units ignoring case and surrounding spaces. A missing or blank name defaults to
  the body number in the database, which is how existing units got theirs (feature 007).
- Daily assignments (feature 010): drivers are assigned to units day by day on the Units page's
  Daily assignment view (`/units?view=daily&date=YYYY-MM-DD`, any date, owner and staff). One driver
  per unit and one unit per driver per day, enforced by unique indexes on `unit_assignments`; saving
  goes through `save_unit_assignment` (insert, or overwrite with the `updated_at` the card showed).
  Today and future dates pre-fill each unsaved card with the unit's latest earlier driver
  (`latest_unit_assignments_before`); past dates start empty, and pre-fills are never stored. Once a remittance is saved for a
  unit and date, that day's assignment is locked until the remittance is reversed. A unit's current
  driver anywhere in the app is its saved assignment for today (`lib/assignments/current-drivers.ts`).
  Primary assignments, days off and backup coverage are read-only history.
- Unit status over time (feature 010): every status change is recorded in `unit_status_changes`
  (written by a trigger, effective on its fleet date). A unit is blocked on a date when its status in
  effect then is In repair or Retired (`unit_status_on`, mirrored by `lib/units/status-on.ts`); dates
  before the change are never affected. A unit appears in the daily views from its "In service from"
  date (feature 038, `units.in_service_from`, inclusive; never in the future, never later than the unit's
  earliest assignment or remittance). It defaults to the day the unit is added and is editable on the Add
  unit form and the unit page; the owner can also set one date on all units at once (`set_units_in_service_from`,
  preview then apply). `created_at` is only an audit timestamp now. A saved remittance before the start
  date still shows its card.
- Releasing (feature 010): setting a unit to In repair or Retired, archiving it, or deactivating or
  archiving a driver soft-deletes their assignments dated today or later, except days that already
  have a remittance. The screens confirm first when any exist. Released assignments are not restored.
- Archive (feature 010): units are archived (`units.archived`), never deleted; `soft_delete_record`
  refuses units. Archived units are hidden from the Units list (unless "Show archived"), both daily
  views, and pickers for new records; their history stays in remittance List view and reports.
- Release day: migration `20261101000300` seeds today's assignments from the old model (the primary,
  or the backup covering the primary's day off). Apply it on the morning the app is deployed.
- Expenses (feature 011): one **Expenses** page (`/expenses`) replaces Expenses and Maintenance.
  Feature 032: units appear by their **Unit name** (e.g. ROLNET-1) with body and plate number in the Unit choice,
  list, filter and delete confirmation (`lib/expenses/unit-label.ts`); search matches the name. The Download report card has an
  unchecked-by-default "Include an overall sheet for all units" box that adds an **All units** sheet first (totals by unit and by
  category, built in the browser from the same month JSON; no route or schema change). The preview shows it too.
  Every expense has a fixed category (`expense_category` enum, in this order): Change Oil, Front
  Tire, Rear Tire, Engine Sprocket, Chain, Rear Sprocket, Battery, or Others. Main categories carry
  a **date replaced** (`replaced_date`); Others carries a typed **category name**
  (`custom_category`, 1–80 characters, spaces tidied) and shows "N/A" in Last Replaced. The check
  `expenses_category_shape_check` enforces this. Dates can't be in the future (checked by the app's
  validation; the database accepts them so far-future pgTAP fixtures keep working). Staff add and
  edit; only the owner deletes, through `soft_delete_record` with a stale check, and the delete is
  audited with the full old values. There is no restore on any screen.
- The maintenance move (migration `20261101000600`): every non-deleted part replacement and tire
  installation was copied into expenses by `move_maintenance_into_expenses()`. Part names map to a
  main category through a fixed variant list (`maintenance_category_for`, mirrored by
  `mainCategoryFor` in `lib/expenses/categories.ts`), otherwise they become Others with the part
  name. Tires map Front to Front Tire and Rear left/right to Rear Tire. Mileage and next-due values
  go into the notes. ₱0 records are marked **Needs review** (`needs_review`; only migrations can set
  it, and saving a real amount clears it), and every moved row keeps `source_table`/`source_id`
  ("Moved from maintenance" filter). `verify_maintenance_move()` checks per unit that counts and
  peso sums match, and the migration rolls back on any mismatch. **Back up `expenses`,
  `part_replacements` and `tire_installations` before applying it to a database with real data.**
- Retired maintenance writes (migration `20261101000700`): `part_replacements`,
  `tire_installations` and the old `expense_categories` list are read-only (no write policies, not
  soft-deletable, read-only in API v1). `replace_tire_installation` and `due_maintenance` are no
  longer callable by the app, so next-due reminders and the dashboard's maintenance panel are gone.
  `/maintenance` and `/maintenance/{unitId}` redirect to `/expenses` (filtered to the unit).
- Mileage (feature 011): the owner records readings on the unit detail page, which lists them
  newest first; staff use "Record mileage" on each unit card in the Units Daily view. The rules are
  unchanged (`validate_mileage_reading`).
- Driver absences (feature 012): a **Day-off** covers one date; an **On-leave** covers a date range
  or is open-ended (`driver_absences`, reason from a fixed list). The driver stores only Active or
  Inactive (`is_active`); **Status today** is derived: Inactive, else Day-off/On-leave when an
  absence covers today, else Active. An absence covers a date when it isn't cancelled, the date is on
  or after `start_date`, on or before `end_date` (if any), and before `ended_early_on` (if any)
  (`driver_absent_on`, mirrored by `covers()` in `lib/drivers/absences.ts`). Absences end by date on
  their own; nothing runs on a schedule and the system never ends a leave. The exclusion constraint
  `driver_absences_no_overlap` stops one driver's absences from covering the same date. Inactive
  drivers can't get absences. Owner and staff manage absences; past start dates are allowed and past
  assignments and remittances never change.
- Availability (feature 012): a driver is offered in the Units Assign driver dropdown on a date only
  when Active, not absent that date, licensed that date, and not saved on another unit that date
  (`lib/drivers/availability.ts`); `validate_unit_assignment` also refuses an absent driver. Pre-fill
  skips a driver who is absent. The dashboard's backup list leaves out drivers absent today.
- Releasing for absences (feature 012): `save_driver_absence` adds or edits an absence and
  soft-deletes the today-and-later assignments it newly covers, in one transaction, only when the
  caller passes exactly that list (the dialog confirms it first; a changed list returns "Assignments
  for these dates changed. Review them again."). An assignment with a remittance is never released:
  the absence save is refused. Marking a driver Inactive keeps those locked assignments (feature 010).
  Cancel (upcoming only), End early (covering today; sets `ended_early_on` to today, optionally
  cancelling upcoming absences), and "Still on leave" go through `cancel_driver_absence`,
  `end_driver_absence`, and `confirm_driver_leave`.
- Role history (feature 012): Primary/Backup is a label only. `set_driver_role` (security definer,
  any approved user, because driver updates are owner-only under RLS) changes `driver_kind` and logs
  `driver_role_changes` together; `undo_driver_role_change` reverts the caller's latest change within
  60 seconds and withdraws (soft-deletes) its entry. The role on a past date is the latest change on
  or before it, or the first change's previous role, or the current role when nothing is logged
  (`roleOn` in `lib/drivers/role-on.ts`); the Remittances cards, the unit and driver pages use it.
  Existing drivers have no history rows. API v1 no longer updates `driver_kind`.
- Stale leave flag (feature 012): an open-ended leave open `stale_leave_amber_days` (14) or more is
  flagged amber, `stale_leave_red_days` (30) or more red; "Still on leave" hides the flag until the
  check date plus `stale_leave_snooze_days` (7). The thresholds are `fleet_settings` columns (no
  screen yet). Flags are informational only: they never change availability or end a leave, and no
  notification is sent. The Drivers list banner's dismiss lasts for the browser session.
- Documents (feature 013): a document is every `documents` row with one type and holder; the one
  `current` row is the current version, `superseded` rows are History (newest `superseded_at`
  first), and `reverted` rows are Reverted uploads. A document whose only version was reverted has no
  current row and counts as removed. Every action is one security definer function that starts with
  `require_owner()`, takes an advisory lock, and checks the current version the caller saw:
  `save_compliance_document` (first upload or renewal), `revert_document_upload` (modal and toast
  Undo; refused right after a Restore), `restore_document_version`, and
  `bring_back_document_version` (only while the file is kept). Each writes a `document_events` row
  (Activity, also in the audit log). No row is ever deleted.
- Document retention (feature 013): a reverted file is kept 30 days (`purge_after`). The app hides
  it once that date passes. `POST /api/cron/purge-document-files` (Bearer `CRON_SECRET`) deletes due
  Storage objects with the server-only service-role client (`lib/supabase/service.ts`, importable
  only from `app/api/cron/**`) and stamps `file_deleted_at` through `mark_document_files_deleted`
  (service_role only). `.github/workflows/purge-document-files.yml` calls it daily at 02:00 Manila
  using the repository secrets `PURGE_URL` and `CRON_SECRET`. GitHub turns scheduled workflows off
  after 60 days without commits in a public repository; the Documents page then shows "File cleanup
  is overdue". Turn it back on from the repository's Actions tab ("Enable workflow").
- Documents page URL (feature 013): `sort` (`expiry`, `expiry-desc`, `name`, `type`), `usearch`,
  `utype`, `ustatus`, `dsearch`, `dstatus` (comma lists), `upage` (10 folders per page) and `doc` (the
  open details modal). The
  old `?expiry=due` maps to Expired and Due in both panes, and `/documents/<id>` redirects to the
  current version's modal.

## Lists and dashboard (feature 006)

- Every record list shows 10 rows per page. The page and search live in the URL: `?page=N&q=text`
  for a page's main list, and a per-list prefix on detail pages (`assignments_page`, `documents_q`,
  …). Changing the search drops that list's page; page 1 and empty values are left out of the URL.
- Top-level lists page and search in the database (`lib/pagination/list-page.ts`,
  `lib/pagination/search-filter.ts`, specs in `lib/pagination/search-specs.ts`). Names on related
  rows are matched through an id lookup; enum columns are matched by their display labels.
  Detail-page lists are already fully loaded for coverage logic, so they page in memory (`pageRows`).
- The main lists also have sort and filter (`sort`, `from`/`to` dates, and per-list filters such
  as `status`, `unit`, `category`): a date button with quick ranges and a Filters panel next to
  search, removable chips, and a Sort menu beside the record count (`components/ui/list-controls.tsx`). Each list declares its sorts and filters once in
  `lib/pagination/list-control-specs.ts`; `lib/pagination/list-controls.ts` validates the URL,
  applies it to the Supabase query, and does the same in memory for demo mode. Unknown values are
  ignored; changing a sort or filter drops the page. The dashboard's "View all" links use these
  filters: `/units?status=in_repair`, `/drivers?kind=backup`, `/documents?ustatus=expired,due&dstatus=expired,due` (feature 013), and the
  owner-only `/remittances?view=list&balance=unpaid`.
- The dashboard has four bands, in this order on phones: Needs attention (expiring documents and
  unpaid balances, most urgent first; the maintenance panel was retired in feature 011), Fleet status (extradors today, units in repair),
  This month (figures and charts from `dashboard_monthly_unit_summary`, matching the monthly
  report), and Recent activity. Panels show 3 rows on phones and up to 5 on wider screens.

## Sinking fund (feature 015)

- `/sinking-fund` (nav item after Expenses) tracks a shared savings ledger: participants save, borrow from
  their own savings at 5% for one month (principal in steps of ₱100), and repay; loan interest goes to a
  shared Interest fund the owner shares by savings (feature 016, below). Views are `?view=transactions|top|participants`; the other
  URL state (`q`, filters, `n` for Load more, `rank`/`period`/`at`, `psort`, `detail`) is in
  `lib/sinking-fund/url-state.ts`.
- Money is integer centavos; the 5% rate is stored per loan in basis points (`500`). Savings, loan balances
  and status, and the Interest fund are never stored: they are derived from the non-voided rows of
  `sf_transactions` (views `sf_loans_v` and `sf_ledger_v`, functions `sf_*`). Rows are voided, never deleted.
  "Withdrawal" in the UI is the owner closing an overdue loan (`loan_withdrawal`); "Savings withdrawal" pays
  savings out (`savings_withdrawal`).
- Every action is one `security definer` SQL function behind one advisory lock, and each re-validates the
  whole timeline, so savings and the Interest fund are never negative on any date (back-dated entries and
  voids included). Owner-only functions call `require_owner()`; the app also checks the owner role in
  `app/actions/sinking-fund.ts`.
- `lib/sinking-fund/rules.ts` and `ledger.ts` mirror the rules for previews and demo mode, and `aggregate.ts`
  mirrors the read model. Worked examples A and B are tested in Vitest (`tests/unit/sinking-fund-*.test.ts`)
  and in pgTAP (`supabase/tests/constraints/410..430` and `supabase/tests/rls/100_sinking_fund_rls.sql`).
- Demo mode shows seeded data (`lib/sinking-fund/demo-data.ts`) and refuses writes;
  `tests/e2e/sinking-fund.spec.ts` runs in demo mode.
- Add participant (feature 033) adds several people in one save: drivers picked as removable chips (their name comes
  from the driver record) and typed names in separate rows, up to 50. `sf_add_participants(jsonb)` creates the
  batch in one transaction, so any refused entry saves nobody; the list rules live in
  `lib/sinking-fund/participant-batch.ts`. `sf_add_participant` and `addParticipant` remain for single adds.
  pgTAP: `supabase/tests/constraints/480_sf_add_participants.sql`.

### Sharing the Interest fund and closing the year (feature 016)

Feature 016 replaces 015's equal split: the owner's **Distribute** shares the fund in proportion to savings and
closes the year.

- Each ticked participant's share is proportional to savings and, since feature 023, a **whole peso**, with the shares
  adding up exactly to the fund (`proportionalShares` in `lib/sinking-fund/rules.ts`, `sf_distribute_interest` in SQL,
  migration `20261130000100_sf_whole_peso_shares.sql`). With P = whole pesos in the fund and S = the ticked savings, each
  gets `floor(P x savings / S)` pesos; the pesos still unassigned go one each to the participants who lost the most to
  rounding down (ties: larger savings, then name by plain character code / SQL `collate "C"`, then id). If the fund
  holds centavos, the leftover under one peso goes to the largest saver, so nothing stays in the fund. Distributions
  made before feature 023 keep their centavo shares and remainder. Shares show without decimals via `formatWholePesos`
  (`lib/money/centavos.ts`). The pop-up previews the shares and sends the total it showed; the database refuses the
  distribution if the figures changed.
- The distribution **closes the year**: it saves each participant's savings before, share, and ended total in
  `sf_distribution_participants`, and writes a `cycle_close` ledger row ("Year-end close") that takes their savings
  back to ₱0.00. Nothing is deleted. Loans, balance, and payments are ₱0.00 because a close is refused while a ticked
  participant has an Open or Overdue loan; "payments received" and "interest collected" count after the latest close
  (the cycle start, `sf_cycle_start()`). Cards, the donut, and rankings show the current cycle; the monthly chart keeps
  every month.
- After a close, nothing can be dated on or before the close date for that participant, and their older rows cannot
  be voided (`sf_guard_closed_cycle`, `sf_void_transaction`). A close can be voided as a whole only while nothing newer
  was recorded for its participants. A distribution date cannot be earlier than a ticked participant's last activity.
- **View history** (owner only) lists every distribution; each opens a table of participants sorted from the highest
  ended total to the lowest, with the Sinking fund total for the year, and a **Download Excel** button
  (`GET /api/sinking-fund/distributions/{id}/xlsx`, built with the feature 014 workbook writer: one A4 page, narrow
  margins). Distributions made before the year-end close show their shares and "Not recorded" for ended totals.
- Tests: Vitest `sinking-fund-*.test.ts` (shares, demo cycle, workbook), pgTAP
  `supabase/tests/constraints/440_sf_proportional_distribution.sql` and `supabase/tests/rls/110_sf_distribution_rls.sql`.
  Playwright needs demo mode on its own dev server (one `next dev` per folder): start the `demo-dev` entry of
  `.claude/launch.json` and set `PLAYWRIGHT_BASE_URL=http://localhost:3200`.

### Landscape phones (feature 027)

Screens 500px tall or less use a compact layout (icon rail, thin header, two-column forms, 2 to 3 card
columns). `tests/e2e/landscape-layout.spec.ts` runs in the Playwright projects `landscape-740x360`,
`landscape-844x390`, `landscape-915x412` and `landscape-956x440`, plus `desktop` (1280x800) as a regression
guard; the 360px `mobile` project ignores it. Like the other e2e specs it needs demo mode:

    $env:PLAYWRIGHT_BASE_URL = "http://localhost:3200"
    corepack pnpm exec playwright test tests/e2e/landscape-layout.spec.ts

If a CSS change in `app/globals.css` does not show up in the demo dev server, stop it and delete `.next/dev/cache`
and `.next/cache`, then start it again (the Turbopack cache can go stale after a `git stash`).

## Super admin account creation (feature 035)

One reserved super admin creates owner and staff accounts. It has no database record and no Supabase session.

- **Settings** (server-only, never `NEXT_PUBLIC_*`; all three must be set or the feature is off): `SUPERADMIN_USERNAME`,
  `SUPERADMIN_PASSWORD_HASH`, `SUPERADMIN_SESSION_SECRET`. Make the last two with
  `node scripts/hash-superadmin-password.mjs` (asks for the password, writes no file). On Cloudflare Workers add all three
  as secrets. The real password never goes in the repo; `.env.example` has empty placeholders only. Demo mode turns the
  super admin off.
- **Sign-in**: the normal login screen; the field accepts an email or the reserved username. A wrong password, a locked
  attempt and any non-email username all show the same "Email or password is incorrect" message.
- **Session**: signed `rolnet_sa` cookie, HttpOnly, 7 days, no server record. Sign out clears it.
- **What it can do**: open `/settings/staff`, add an owner or staff account (name, email, password of at least 8 characters,
  role) and read the account list. Fleet pages send it back to Staff accounts, and the database denies it every fleet row.
- **How accounts are made**: one Auth admin call with `email_confirm: true` and `app_metadata`
  (`provisioned_by: super_admin`, `provisioned_role`). The `handle_new_user` trigger builds the approved profile in the
  same insert and marks `profiles.provisioned_by_super_admin`. Audit history shows "by Super admin" for those entries.
- **Throttle**: 5 failed attempts per client and 20 overall in 15 minutes lock super admin sign-in for 15 minutes
  (`superadmin_login_throttle`, service-role functions only). Accepted risks: a spoofed `x-forwarded-for` can rotate the
  per-client key off Cloudflare (the overall cap still holds), and sustained bad attempts can lock the real super admin
  out for 15 minutes at a time.
- **Tests**: unit and integration tests run without a backend. The Playwright spec `tests/e2e/super-admin-accounts.spec.ts`
  needs the three settings in the app plus `E2E_SUPERADMIN_USERNAME` and `E2E_SUPERADMIN_PASSWORD`.

## Validation and release

Run lint, typecheck, tests, vinext check, and build:vinext. With a database runtime, also run all Supabase migrations, pgTAP, Storage/RLS tests, Playwright journeys, 100-unit/24-month dashboard performance checks, report reconciliation (a month's XLSX totals against List view and the Expenses page), and the acceptance protocol in specs/001-fleet-management/quickstart.md.

The remaining integration checkpoints are tracked in specs/001-fleet-management/tasks.md: T026, T043, T054, T065, T077, T090, T101, T108, T112, T115. They remain unchecked until a working Supabase runtime is available.

## Troubleshooting

- Demo login fails: verify .env.local has NEXT_PUBLIC_DEMO_MODE=true, restart Next.js, and use the credentials shown on the login page.
- Supabase connection refused: start the local stack or switch to demo mode.
- Docker/Podman on Windows: the CLI alone is insufficient; WSL2 or an approved Linux VM is required.
- Cloudflare build warning: vinext currently reports known partial support for middleware/cache behavior; treat vinext check and the Workers build as release gates.

## Production deploy

Branches: all work and PRs go to `dev`; `main` is production and only changes through a `dev` to `main` PR.
Production is Cloudflare Workers (`rolnet-fleet`, https://rolnet-fleet.rolnet-app.workers.dev) on the Supabase project
`rolnet-prod` (ref `gudierhikhdbwqlzqgqv`, Seoul). The dev database is `rolnet-dev`.

**Each release**

1. Merge the `dev` to `main` PR once both CI checks pass.
2. If the release adds a migration, push it to prod before the code goes live:
   `supabase link --project-ref gudierhikhdbwqlzqgqv`, `supabase db push --dry-run`, `supabase db push`, then link back to
   `qtuycyjwkefhlvtynioi` so a stray push cannot hit prod. Never push `seed.sql`.
3. The `deploy` workflow (`.github/workflows/deploy.yml`) builds with the prod values and runs `wrangler deploy` on every
   push to `main`. It can also be run by hand from the Actions tab.
4. Smoke-test: sign in, add an expense with a receipt photo and download it, open the dashboard, download an XLSX report.

**Manual deploy** (if the workflow is unavailable): check out `main`, set `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_FLEET_TIMEZONE=Asia/Manila` and `NEXT_PUBLIC_DEMO_MODE=false` in the shell, then
`corepack pnpm build:vinext` and `corepack pnpm exec wrangler deploy` (after `wrangler login`). `NEXT_PUBLIC_*` values are
baked in at build time.

**Repository secrets for the workflow**: `CLOUDFLARE_API_TOKEN` (an API token with the "Edit Cloudflare Workers" template),
`CLOUDFLARE_ACCOUNT_ID`, `PROD_SUPABASE_URL`, `PROD_SUPABASE_ANON_KEY`.

**Worker secrets** (set once with `wrangler secret put`, kept across deploys): `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`,
`SUPERADMIN_USERNAME`, `SUPERADMIN_PASSWORD_HASH`, `SUPERADMIN_SESSION_SECRET` (see the super admin section above).

**Gotchas learned on the first deploy**

- `wrangler.jsonc` must keep `"main": "vinext/server/app-router-entry"`. Without it `wrangler deploy` uploads only static
  files and every route returns 404.
- `vinext deploy` moved to `@vinext/cloudflare`; this repo deploys with plain `wrangler deploy` instead.
- A Supabase project created without automatic table grants returns 42501 on every table. Migration
  `20270102000400_grant_table_privileges` writes the grants explicitly; keep granting new tables in their own migration.
- In Supabase, set Authentication > URL Configuration: Site URL = the Workers URL, redirect URL = `<Workers URL>/api/auth/callback`.
- Create the first owner from the super admin screen (`/settings/staff`); there is no SQL bootstrap.

## UI conventions (feature 018)

- Theme: the choice is stored per device under `localStorage["rolnet-theme"]` (`light` or `dark`; absent means follow the device). New colors must be tokens with a dark value in `:root.dark`.
- Save feedback: give a saved row or card `data-record-id="<id>"` and call `markSaved(id, { created })` from `useSaveFeedback()` (or return `recordId` from a `useActionForm` handler) after a successful save only.
- Animation budget: `opacity`, `scale` and `translate` only; enter at most 250 ms, exit at most 150 ms; no looping animation inside lists or tables.
