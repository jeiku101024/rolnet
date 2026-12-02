---
description: "Task list for 026 Security and Cross-Device Hardening"
---

# Tasks: Security and Cross-Device Hardening

**Input**: Design documents from `specs/026-security-responsive-hardening/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md),
[findings.md](findings.md)

**Tests**: Included. The spec requires automatic checks (FR-027, SC-007), and CLAUDE.md requires
lint, typecheck, and tests for every task, plus pgTAP for schema changes.

**Organization**: Tasks are grouped by user story in spec.md. Each task names the finding(s) it
closes (F##) and the research decision (R##) it follows. When a task closes a finding, set that
row's status in `findings.md` to `fixed`.

**Constitution compliance**: The "Constitution Check" in [plan.md](plan.md) passes for principles
I–V and the workflow gates. Every task keeps it passing by following these rules (constitution
1.1.0, CLAUDE.md, project memory):

- **Free tier (I)**: no new paid service and no new runtime dependency. Use only the Supabase
  features available on the free plan.
- **Monolith (II)**: all changes stay inside this app and its one database.
- **Data integrity (III)**: money stays integer centavos, parsed only through
  `lib/money/centavos.ts`. No hard deletes.
  - Multi-step writes (T019) follow the four conditions of the principle III multi-step clause:
    each write is atomic, the order never overstates money, retries end in the same result, and a
    partial failure is explained to the user.
- **Schema (workflow gates)**: schema and SQL change only in the one new migration (T023), with
  pgTAP coverage (T018, T046). Never edit a pushed migration.
  - Recreated functions keep `set search_path = public` and their existing grants, with no new
    `anon` or `authenticated` EXECUTE grant.
  - Pushing to rolnet-dev and running pgTAP need the user's explicit approval first (T024).
- **Mobile-first (IV)**:
  - Every UI change works at 360 px and uses only the tokens and `components/ui/` components.
  - No hex colors or arbitrary sizes, unless the size is added as a token in `app/globals.css`.
  - T056 is the phone-viewport and plain-language acceptance check that principle IV requires.
- **Documents (V)**: the stricter upload checks (T025, T026) must not change how document expiry is
  tracked or shown.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on unfinished tasks)
- **[Story]**: US1–US5 from spec.md

---

## Phase 1: Setup

**Purpose**: Get onto the right branch with the 025 work out of the way.

- [x] T001 Ask the user to commit or stash the uncommitted 025 work on `025-page-skeleton-loading`. Then create and switch to branch `026-security-responsive-hardening` from `main` (pull first), carrying the untracked `specs/026-security-responsive-hardening/` folder and `.specify/feature.json` over. Never commit without the user asking.
- [x] T002 Run `corepack pnpm lint`, `corepack pnpm typecheck`, and `corepack pnpm test` on the new branch, and record the baseline (any tests already failing) at the bottom of `specs/026-security-responsive-hardening/findings.md` under a "Baseline" heading.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared validation schemas used by US1, US2, and US4.

- [x] T003 Add the shared zod schemas to `lib/validation/common.ts` (R8, F08, F24):
  - `centavosSchema = z.number().int().min(0).max(999_999_999)`
  - `positiveCentavosSchema = centavosSchema.min(1)`
  - `isoDateSchema = z.iso.date()`
  - `uuidSchema = z.uuid()`

  Export `MAX_CENTAVOS` from `lib/money/centavos.ts` and reuse it here, so there is one source.
- [x] T004 [P] Add unit tests in `tests/unit/validation-common.test.ts`:
  - 999999999 passes and 1000000000 fails
  - -1 and 1.5 fail
  - `2026-02-31` fails and `2026-02-28` passes
  - a non-UUID fails

**Checkpoint**: Shared schemas are ready.

---

## Phase 3: User Story 1 - Access matches each person's role everywhere (Priority: P1) 🎯 MVP

**Goal**: Server-side access matches FR-002 on every page, endpoint, and action, and demo mode can
never weaken it.

**Independent Test**: For each role (signed out, pending, staff, owner), open every page and call
every endpoint directly. The responses match FR-002 (quickstart §4, steps 1–3).

### Tests for User Story 1

- [x] T005 [P] [US1] Add `tests/unit/demo-mode-lock.test.ts`. It checks that `demoMode` evaluates to `false` when `NODE_ENV=production` and `NEXT_PUBLIC_SUPABASE_URL` is not a localhost or 127.0.0.1 URL, even when `NEXT_PUBLIC_DEMO_MODE=true`. It also checks that demo mode stays `true` under `NODE_ENV=development`. Use `vi.stubEnv` and `vi.resetModules`.
- [x] T006 [P] [US1] Add `tests/unit/staff-approval-guard.test.ts`. It checks that `approveStaff`, `rejectStaff`, and `setStaffStatus` in `app/actions/auth.ts` throw a FORBIDDEN `ActionError` for a staff profile and reject a non-UUID `userId`. Mock `lib/auth/guards.ts` the way other action unit tests do.

### Implementation for User Story 1

- [x] T007 [US1] In `lib/demo/mode.ts`, compute `demoMode` as `NEXT_PUBLIC_DEMO_MODE === "true" && !(NODE_ENV === "production" && the Supabase URL is set and not localhost/127.0.0.1)`. When the flag is ignored, log one `console.warn` explaining why (R2, F02).
- [x] T008 [P] [US1] Create `scripts/assert-no-demo-build.mjs`. It exits 1 with the message "Refusing to build for deploy with NEXT_PUBLIC_DEMO_MODE=true" when that variable is `"true"`. Change `package.json` `build:vinext` to `node scripts/assert-no-demo-build.mjs && vinext build` (R2, F02).
- [x] T009 [US1] Make demo mode refuse writes (R2, F02):
  - Add the existing `guardDemo` / `refuseInDemo` pattern to every exported write in `app/actions/remittances.ts`, `app/actions/expenses.ts`, `app/actions/mileage.ts`, `app/actions/remittance-corrections.ts`, `app/actions/units.ts`, `app/actions/drivers.ts`, `app/actions/driver-absences.ts`, and `app/actions/unit-assignments.ts`.
  - Move the shared helper into `lib/demo/guard.ts` (`refuseInDemo(message?)`) and use it from `documents.ts` and `sinking-fund.ts` too.
- [x] T010 [US1] Guard the staff approval actions in `app/actions/auth.ts` (R11, F14):
  - In `approveStaff`, `rejectStaff`, and `setStaffStatus`, call `requirePermission("manage_users")` first, then `uuidSchema.parse(userId)`.
  - Return RPC errors as `ActionError`.
  - Update the inline actions in `app/(owner)/settings/staff/page.tsx` so a failure is shown to the owner, not discarded.
- [x] T011 [P] [US1] Create `app/(operations)/layout.tsx` and `app/(owner)/layout.tsx`. Each one calls `await requireApprovedSession()` and renders `children` unchanged. Keep every per-page guard. Read `node_modules/next/dist/docs/` on layouts first, and confirm this doesn't break `cacheComponents` / Suspense skeletons from feature 025 (R11, F15).
- [x] T012 [P] [US1] In `lib/auth/same-origin.ts`, return false (reject) when the `Origin` header is missing on a POST. Update any unit test that assumed fail-open (R11, F16).
- [x] T013 [P] [US1] Add `import "server-only";` as the first line of `lib/supabase/service.ts`. Confirm the `server-only` package resolves; Next bundles it (R11, F17).
- [x] T014 [P] [US1] Make the v1 API reject unknown resources and malformed IDs (R8, F24):
  - In `lib/domain/crud.ts`, replace the `resources[name]` lookup with `Object.hasOwn(resources, name)`, and return a NOT_FOUND ApiError otherwise.
  - In `app/api/v1/[...segments]/route.ts`, call `readUuid(id, "id")` on every route that takes an `id`.
- [x] T015 [P] [US1] Parse every `id` argument with `uuidSchema.parse` in `app/actions/expenses.ts` (`updateExpense`, `deleteExpense`, `prepareReceiptUpload`, `getReceiptUrl`), `app/actions/units.ts`, and `app/actions/drivers.ts` (F24).

**Checkpoint**: Access is enforced on the server everywhere, and demo mode is locked. Update F02,
F14–F17, and F24 in `findings.md`.

---

## Phase 4: User Story 2 - Money and records cannot be corrupted by crafted input (Priority: P1)

**Goal**: No double-counted money, no impossible amounts, no forged actors, and no mislabeled
uploads.

**Independent Test**: Run quickstart §4 steps 4–6, and confirm stored data is unchanged after each
crafted request.

### Tests for User Story 2

- [x] T016 [P] [US2] Add `tests/integration/api/remittance-concurrent-edit.test.ts` (R1, F01):
  - Two `editDailyRemittance` calls with the same `expectedUpdatedAt`, both raising ₱100 to ₱180, run concurrently or in sequence.
  - Expect exactly one to succeed, the other to return `STALE_RECORD`, and active payments to total 18000 centavos.
  - Follow the setup in `tests/integration/api/concurrency-idempotency.test.ts`.
- [x] T017 [P] [US2] Add `tests/unit/upload-sniff.test.ts` for `sniffUploadType(bytes)`:
  - `%PDF-` returns `application/pdf`.
  - `FF D8 FF` returns `image/jpeg`.
  - `89 50 4E 47 0D 0A 1A 0A` returns `image/png`.
  - `RIFF????WEBP` returns `image/webp`.
  - Plain text returns `null`.
- [ ] T018 [P] [US2] Add pgTAP `supabase/tests/rls/260_security_hardening_rls.sql`. As an approved staff user, assert:
  - An expense with `amount_centavos = 1000000000` is rejected.
  - An insert sending another user's `created_by` and a 2020 `created_at` is stored with `created_by = auth.uid()` and `created_at` ≈ `now()`.
  - An update cannot change `created_by` or `created_at`.
  - A `driver_absence_confirmations` insert with someone else's `confirmed_by` is stored as `auth.uid()`.
  - A pending user's mileage insert raises the RLS error, not the mileage-validation message.
  - `authenticated` lacks INSERT on `audit_events` and TRUNCATE on `expenses`.
  - Approving a staff registration writes an audit row with `entity_type = 'profiles'`.
  - Staff selecting an existing `documents` row by ID gets 0 rows, exactly as for a random UUID (FR-008).
  - No receipts DELETE policy exists on `storage.objects`.

### Implementation for User Story 2

- [x] T019 [US2] Fix the concurrent payment edit in `app/actions/remittances.ts` `editDailyRemittance` (R1, F01):
  - Before any payment change, always run a guarded touch: `update remittances set notes = <value.notes || null> where id = ? and updated_at = value.expectedUpdatedAt and deleted_at is null returning updated_at`.
  - If no row comes back, throw `STALE_RECORD` with the existing message.
  - Remove the notes-only branch.
  - Make `expectedUpdatedAt` required in `editDailyRemittanceSchema` (`lib/validation/remittances.ts`). Confirm `components/remittances/daily-card.tsx` always sends it.
- [x] T020 [US2] On a 23505 unique violation during idempotent inserts, re-select the row by its idempotency key and return it as a replay, matching `lib/domain/crud.ts:70` (F25). This covers `insertPayment`, `createRemittance`, `addRemittancePayment`, and `saveDailyRemittance` in `app/actions/remittances.ts`, and `createExpense` in `app/actions/expenses.ts`.
- [x] T021 [P] [US2] Replace every raw money field with `centavosSchema` / `positiveCentavosSchema`, and every `isoDate` regex with `isoDateSchema`, from `lib/validation/common.ts` (R8, F08, F24). Files: `lib/validation/remittances.ts`, `expenses.ts`, `sinking-fund.ts`, `units.ts`, `drivers.ts`, `driver-absences.ts`, `unit-assignments.ts`, `documents.ts`, `dashboard.ts`.
- [x] T022 [US2] In `lib/domain/resource-config.ts`, give each resource a `schema` (the existing zod schema for that resource, `.partial()` for update), and run it in `lib/domain/crud.ts` `input()` after the field allowlist (R8, F09).
  - Remove `lifecycle_status`, `superseded_by_id`, and `object_path` from the documents `createFields`.
  - In `app/api/v1/[...segments]/route.ts`, validate the receipt finalize body with `receiptUploadSchema`.
  - Restrict the document upload extension to `pdf|jpg|jpeg|png|webp`.
- [ ] T023 [US2] Create `supabase/migrations/20261201000100_security_hardening.sql` exactly per [data-model.md](data-model.md) (R8, R10; F08, F11, F18–F23):
  - **Caps**: `check (amount_centavos <= 999999999)` on `expenses` and `remittance_payments`, and `amount_due_centavos <= 999999999` on `remittances`. Add each `NOT VALID`, preceded by a `do $$` block that raises if any existing row is above the cap, then `VALIDATE`. Add the same cap inside `sf_check_amount()` and on the `sf_transactions` amount column.
  - **`set_audit_fields()`**: on INSERT with `auth.uid()` not null, set `created_by := auth.uid()` and `created_at := now()`; on UPDATE, set `created_by := old.created_by` and `created_at := old.created_at`.
  - **Actor trigger**: a new BEFORE trigger on `driver_absences` / `driver_absence_confirmations` sets `confirmed_by` on INSERT, and `cancelled_by` / `ended_early_by` when they change, to `auth.uid()`.
  - **Unapproved guard**: add `if auth.uid() is not null and not public.is_approved_user() then return new; end if;` at the top of `validate_mileage_reading()` and `validate_driver_assignment()`.
  - **Soft-delete guard**: attach `guard_soft_delete_columns` to `unit_assignments`, `driver_absences`, and `driver_absence_confirmations`.
  - **Audit entity type**: recreate `approve_staff_registration`, `reject_staff_registration`, and `set_staff_account_status` with `'profiles'` as the `write_audit_event` entity type. Keep their signatures, `set search_path = public`, and existing grants.
  - **Grants**: `revoke insert on public.audit_events from authenticated`; `revoke truncate, references, trigger on all tables in schema public from authenticated`, plus the matching `alter default privileges`.
  - **Storage**: set the `documents` bucket's `allowed_mime_types` to `{application/pdf,image/jpeg,image/png,image/webp}`, and drop the receipts DELETE policy on `storage.objects`.
  - Read the original function bodies from the latest migration that defines each one. Never edit old migrations. Use a function replacer if editing SQL with JS (see memory: JS replace eats `$$`).
- [ ] T024 [US2] Ask the user before touching rolnet-dev. With approval, push the T023 migration and run the full pgTAP suite through the rollback wrapper. Fix until it is all green.
- [x] T025 [P] [US2] Add `lib/uploads/sniff.ts` with `sniffUploadType(bytes: Uint8Array): AllowedMime | null` (R9, F10).
  - Call it in the client upload paths, `lib/uploads/documents.ts` and `lib/uploads/receipts.ts`, on the first 12 bytes before uploading. Refuse with "This file isn't a real PDF, JPG, PNG or WebP. Choose another file."
- [x] T026 [US2] Verify uploads on the server when finalizing (R9, F10, F26):
  - In the document and receipt finalize actions (`app/actions/documents.ts`, `app/actions/expenses.ts` `finalizeReceiptUpload`), create a 60 s signed URL and `fetch` it with `Range: bytes=0-15`. Require `sniffUploadType` to match the declared MIME, and confirm the object exists and its size matches `sizeBytes`.
  - On a mismatch, remove the object and throw the same plain-language error.
  - Add `expectedUpdatedAt` to `finalizeReceiptUpload`.
- [x] T027 [P] [US2] Add an optional `expectedUpdatedAt` to the mileage correction path in `app/actions/mileage.ts` `upsertMileageReading`. When it is present, use a guarded update instead of an upsert, and throw `STALE_RECORD` on 0 rows (F26).

**Checkpoint**: Money and records are safe against crafted input. Update F01, F08–F11, F18–F23,
F25, and F26.

---

## Phase 5: User Story 3 - Every screen works on supported devices and browsers (Priority: P2)

**Goal**: There is no sideways scroll or clipped control at 360 px or 412 px in Android Chrome, and
everything works at 1280 px desktop.

**Independent Test**: The overflow sweep (T049) passes, and the manual pass on a real Android phone
(quickstart §8) finds no blocking issue.

### Implementation for User Story 3

- [ ] T028 [P] [US3] Fix the date picker width (R12, F12):
  - In `components/ui/month-calendar.tsx`, make the day cells `size-10` instead of `w-11` with `p-0.5`.
  - In `components/ui/popover.tsx`, use `p-2 sm:p-3`.
  - Use design tokens only, with no arbitrary sizes. Check `DESIGN.md`.
- [ ] T029 [P] [US3] Use `text-base md:text-sm` on the `Select` trigger in `components/ui/form-field.tsx` and the search select in `components/ui/list-search.tsx` (R12, F13).
- [ ] T030 [P] [US3] Fix dialog heights (R12, F27):
  - In `components/ui/alert-dialog.tsx`, add `max-h-[calc(100dvh-2rem)] overflow-y-auto` to the popup. If arbitrary values are disallowed, add a token or utility to `app/globals.css`.
  - In `components/ui/dialog.tsx`, keep a 1rem gap from the screen edges on phones.
- [ ] T031 [P] [US3] Replace `size="sm"` with the default size plus the `touch-target` class on primary controls: the Distribute button in `components/sinking-fund/summary-strip.tsx` and the action buttons in `components/drivers/driver-notices.tsx` (R12, F27).
- [ ] T032 [P] [US3] Replace `min-h-screen` with `min-h-dvh` and `h-screen` with `h-dvh` in `app/layout.tsx`, `components/**/app-shell.tsx`, and `components/**/sidebar.tsx` (R12, F27).
- [ ] T033 [P] [US3] Set `useWebWorker: false` in `lib/uploads/compress-image.ts`, so the worker is not loaded from the CDN and blocked by the CSP (R6, F28).

**Checkpoint**: Layout fixes are in. Update F12, F13, F27, and F28. Their regression tests are in
US5.

---

## Phase 6: User Story 4 - The app protects itself in the browser and on the network (Priority: P2)

**Goal**: Strict headers, no cached data after sign-out, a 7-day idle sign-out, safe redirects, and
stronger passwords.

**Independent Test**: Run quickstart §5 and §7.

### Tests for User Story 4

- [ ] T034 [P] [US4] Add `tests/unit/return-path.test.ts` covering every row of the `safeReturnPath` table in [contracts/session-and-auth.md](contracts/session-and-auth.md).
- [ ] T035 [P] [US4] Add `tests/unit/security-headers.test.ts`. It checks the production and development header sets from `lib/security/headers.ts` against [contracts/http-headers.md](contracts/http-headers.md): no `'unsafe-eval'` in production, present in development; `object-src 'none'`; and HSTS in production only.
- [ ] T036 [P] [US4] Add `tests/unit/passwords.test.ts`. The register schema rejects 9 characters, accepts 10, rejects 73, and rejects `Password123` (case-insensitive list hit).
- [ ] T037 [P] [US4] Add `tests/unit/idle-session.test.ts` for the pure helper `decideIdle(hasSession, seenIso, now)`. It returns `"pass"`, `"refresh"`, or `"signout"` per the table in [contracts/session-and-auth.md](contracts/session-and-auth.md), at the 12-hour and 7-day boundaries.

### Implementation for User Story 4

- [ ] T038 [US4] Create `lib/auth/return-path.ts` `safeReturnPath(raw, origin)` per the contract (R3, F03):
  - Reject backslashes, control characters, a leading `//`, any scheme, `/login*`, and `/register*`.
  - Then resolve against the origin and require the same origin.
  - Otherwise return `/`.
  - Use it in `app/api/auth/callback/route.ts`.
- [ ] T039 [US4] Create `lib/security/headers.ts` exporting `securityHeaders(env: "production" | "development")` per [contracts/http-headers.md](contracts/http-headers.md) (R6, F06).
  - Replace the inline header list in `next.config.ts` with `securityHeaders(process.env.NODE_ENV === "development" ? "development" : "production")`.
  - Keep `script-src 'unsafe-inline'` (clarification Q1).
- [ ] T040 [US4] Create `lib/auth/session-idle.ts` with `decideIdle` (pure) and the cookie constants: `rolnet_seen`, `HttpOnly`, `Secure` in production, `SameSite=Lax`, `Path=/`, `Max-Age=604800`, refreshed when older than 12 hours (R4, F04).
  - Wire it into `lib/supabase/middleware.ts` `updateSupabaseSession`:
    - Skip `/api/cron/*`.
    - On `"signout"`, call `supabase.auth.signOut()` and clear the auth cookies and `rolnet_seen`. Then:
      - Page requests: redirect (307) to `/login?next=<path+query>&reason=idle`.
      - `/api/*`: return 401 `SESSION_EXPIRED` JSON.
      - Form saves (requests with a `Next-Action` header): **never redirect**. Clear the cookies on the request as well as the response, set the request header `x-rolnet-idle: 1`, and let the request continue.
    - On `"refresh"`, set the cookie.
  - In `lib/auth/guards.ts`, when there is no session and the request has `x-rolnet-idle: 1`, `redirect` to `/login?reason=idle&next=<safeReturnPath(Referer path)>` instead of plain `/login`. The guard runs before any write, so nothing is saved. Follow the "Form saves" rule in [contracts/session-and-auth.md](contracts/session-and-auth.md).
  - Also set `rolnet_seen` on a successful sign-in in `app/actions/auth.ts`.
- [ ] T041 [US4] In `lib/supabase/middleware.ts`, set `Cache-Control: private, no-store` on every response for a request that has a Supabase session (R7, F07).
  - In `components/navigation/logout-button.tsx`, after the sign-out action resolves, call `window.location.replace("/login")` so Back doesn't return to a fleet page.
  - Clear `rolnet_seen` in the sign-out action.
- [ ] T042 [US4] Return the user to their page after sign-in (FR-019e, R3):
  - The login page (`app/(auth)/login/page.tsx`, `components/auth/login-card.tsx`) carries `?next=` through the form as a hidden field.
  - The sign-in action redirects to `safeReturnPath(next)` after success.
  - When `reason=idle`, show "You were signed out after 7 days without use. Sign in to continue."
- [ ] T043 [US4] Tighten registration (R5, F05):
  - Create `lib/auth/common-passwords.ts` exporting `COMMON_PASSWORDS: ReadonlySet<string>` with about 200 lowercase common passwords, including `password123`, `123456789a`, `qwertyuiop`, and Filipino-common ones like `iloveyou`.
  - In `app/actions/auth.ts`, the register schema becomes `z.string().min(10, "Use at least 10 characters.").max(72)` plus a refine against the set: "This password is too common. Choose a less common one."
  - Make every validated registration attempt return the single reply from [contracts/session-and-auth.md](contracts/session-and-auth.md). Only rate-limit and network errors get a retry message.
  - Update the register form hint text.
- [ ] T044 [P] [US4] In `supabase/config.toml`, set `minimum_password_length = 10`. Add the hosted-dashboard manual step to `docs/DEVELOPMENT.md`: Auth → Providers → Email → minimum length 10, and confirm the Auth rate limits are on (R5).

**Checkpoint**: The browser and network layer is hardened. Update F03–F07.

---

## Phase 7: User Story 5 - Gaps stay closed after this feature ships (Priority: P3)

**Goal**: Automatic checks catch an unguarded page, an open database function, or a page that
scrolls sideways at 360 px.

**Independent Test**: The planted regressions in quickstart §3 each fail on the first run (SC-007).

- [ ] T045 [P] [US5] Add `tests/unit/route-guards.test.ts` per [contracts/checks.md](contracts/checks.md) §1 (R13, F15).
  - It globs `app/**/page.tsx`, the `(owner)` and `(operations)` `layout.tsx` files, and `app/api/**/route.ts`, then requires a guard call or a `PUBLIC_ROUTES` entry.
  - The report routes' guard is `reportsGuard(` in `lib/reports/http.ts`.
  - The failure message is "<path> has no access guard. Add one or list it in PUBLIC_ROUTES with a reason."
  - Also check every exported async function in `app/actions/*.ts`, except the sign-in and register actions in `auth.ts`. In each one, a guard call (`requireApprovedSession(`, `requirePermission(`, `requireOwner(`, or a local helper that calls one) must appear before the first `.from(`, `.rpc(`, or `.storage`.
    - This guarantees that a form save after the 7-day sign-out writes nothing.
    - The failure message is "<file>#<function> writes before checking access."
- [ ] T046 [P] [US5] Add pgTAP `supabase/tests/rls/270_security_catchalls.sql` with the six assertions in [contracts/checks.md](contracts/checks.md) §2 (R10, F31).
  - Exclude the RLS helper functions by name.
  - Add a header comment listing the allowed `is_approved_user()` definer functions (`save_driver_absence`, `set_driver_role`, `undo_driver_role_change`, `sf_*`) as accepted exceptions per specs 012 and 015.
- [ ] T047 [US5] In `CLAUDE.md`, change the "security definer functions check the caller" rule so `is_approved_user()` is also allowed for functions the spec says staff may call. Ask the user before editing CLAUDE.md (F31).
- [ ] T048 [P] [US5] Add the `android-chrome` (Chromium, `devices["Pixel 7"]`, viewport 360×800) and `desktop-chrome` (`devices["Desktop Chrome"]`, 1280×800) projects to `playwright.config.ts`, and keep `mobile` (R12, F29). Install Chromium if needed: `corepack pnpm exec playwright install chromium`.
- [ ] T049 [US5] Add `tests/e2e/no-horizontal-overflow.spec.ts` per [contracts/checks.md](contracts/checks.md) §3 (R12, F29).
  - Visit every page route in demo mode at 360×800 and 412×915.
  - Open the date picker on Remittances and Expenses, and the add-expense, edit-remittance-card, add-document, and add-deposit dialogs.
  - Assert `document.documentElement.scrollWidth <= window.innerWidth`, with a message naming the route or dialog.
  - **Long values (FR-026)**: add one demo row with a 60-character unit name, a 60-character driver name with no spaces, and an amount of ₱9,999,999.99. Assert there is still no overflow on Remittances, Expenses, Units, and Drivers.
  - **200% text zoom (FR-023)**: on Remittances and Expenses, set `document.documentElement.style.fontSize = "200%"`. Assert there is no overflow and the primary button is visible.
  - **Accessible names (FR-024)**: on every visited page and dialog, assert every `button`, `a[href]`, `input`, `select`, `textarea`, and `[role=button]` has a non-empty accessible name, using Playwright's `locator.evaluate` to read `ariaLabel`, `aria-labelledby`, a `<label>`, or the text content. List any element without a name in the failure.
  - Limit it to the `android-chrome` project.
- [ ] T050 [US5] Add `tests/e2e/headers-smoke.spec.ts` per [contracts/http-headers.md](contracts/http-headers.md) (R6, F29). Skip it with a printed reason unless `PLAYWRIGHT_BASE_URL` is set.
  - When it runs, it checks `/login`, one signed-in page, and one `/_next/static/*` asset for the every-response headers, and checks that the signed-in page has `private, no-store`.
  - If static assets miss the headers under vinext, add `public/_headers` with the same set and re-run.
- [ ] T051 [P] [US5] Add `tests/e2e/idle-signout.spec.ts`: sign in, delete the `rolnet_seen` cookie, reload `/remittances`, expect `/login?…reason=idle` with the 7-day message, sign in, and expect to land back on `/remittances`. It runs only against real auth (skip in demo mode, with a reason).
  - Second case: open a remittance card, delete `rolnet_seen`, then save the card. Expect the `/login?…reason=idle` page, no error screen, and no change to the remittance (U1).

**Checkpoint**: The regression net is in place. Update F15, F29, and F31.

---

## Phase 8: Polish & Close-Out

- [ ] T052 Run the full gate: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`, and `corepack pnpm check`. Fix failures. Compare against the T002 baseline.
- [ ] T053 Run the planted regressions in quickstart §3 (unguarded page, open definer function, `w-96` overflow). Confirm each fails, then revert each one (SC-007).
- [ ] T054 Run `corepack pnpm audit --prod`. Fix or record any high or critical vulnerability (FR-028, SC-009).
- [ ] T055 Run `corepack pnpm build:vinext` with `NEXT_PUBLIC_DEMO_MODE=true` and confirm it fails. Run it without the flag and confirm it passes. Then run the header smoke test against the preview (quickstart §7).
- [ ] T056 Manual walkthrough on a real Android phone with Chrome and on desktop Chrome, following quickstart §4, §5, and §8, plus one best-effort pass in Edge, Firefox, and Safari. Record any blocking issue in `findings.md`. Also check:
  - **Keyboard (FR-022)**: on the phone, focus each field in the add-expense and edit-remittance dialogs. The keyboard never hides the active field.
  - **Keyboard and contrast (FR-024)**: on desktop, Tab through Remittances, Expenses, and the sign-in page. Every control is reached and has a visible focus ring. Spot-check text contrast in light and dark themes with Chrome DevTools' contrast checker.
  - **Downloads (FR-025)**: in Android Chrome and desktop Chrome, download one remittance report, one sinking-fund workbook, and one document file. Each has the right file name and opens.
  - **Forbidden equals missing (FR-008)**: as staff, request `/api/v1/documents/<a real document id>` and `/api/v1/documents/<a random UUID>`. Both return the same 404 body.
  - **Stale tab (edge case)**: open two tabs, sign out in one and sign in as a different user, then save in the other tab. The save runs as the new user or is refused, never as the old user.
  - **Header grade (SC-008)**: after deploying, check the live address at securityheaders.com. The grade is "A" or better.
- [ ] T057 Set the final status of every row in `specs/026-security-responsive-hardening/findings.md` to `fixed` or `deferred (reason)`. 0 critical, high, or medium rows may stay open (SC-002). Update the project memory note `feature-026-status.md`.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001–T002)**: first. T001 needs the user's input.
- **Foundational (T003–T004)**: blocks US1 (T010, T015), US2 (T021), and US4 (T043 uses the zod patterns).
- **US1 (Phase 3)** and **US2 (Phase 4)**: both P1, and independent of each other after Phase 2.
  - T024 (rolnet-dev) needs T023 and the user's approval.
- **US3 (Phase 5)**: independent. It can start right after Setup.
- **US4 (Phase 6)**: independent of US1–US3.
  - T042 needs T038.
  - T041 and T040 both edit `lib/supabase/middleware.ts`, so do them in sequence: T040, then T041.
- **US5 (Phase 7)**:
  - T045 needs T011 (layouts exist).
  - T046 runs with T024.
  - T049 needs T048 and should run after US3.
  - T050 needs T039.
  - T051 needs T040 and T042.
- **Polish (Phase 8)**: after all stories.

### Shared-file notes (no [P] across these)

- `app/actions/remittances.ts`: T009, then T019, then T020.
- `app/actions/expenses.ts`: T009, then T015, then T020, then T026.
- `app/actions/auth.ts`: T010, then T040 (sign-in cookie), then T042, then T043.
- `lib/supabase/middleware.ts`: T040, then T041.
- `lib/domain/crud.ts`: T014, then T022.

## Parallel Examples

**US1**, after T007:

```text
T008 build guard script · T011 group layouts · T012 same-origin · T013 server-only · T014 v1 lookups
```

**US2**, tests first:

```text
T016 concurrent-edit integration test · T017 sniff unit test · T018 pgTAP 260
```

Then:

```text
T021 schemas · T025 sniff helper · T027 mileage
```

**US3**: all of T028–T033 touch different files and can run together.

**US4** tests:

```text
T034 · T035 · T036 · T037
```

## Implementation Strategy

### MVP (P1 first)

1. **Setup and Foundational**: T001–T004.
2. **US1** (T005–T015). This closes the demo-mode high (F02) and the guard gaps.
3. **US2 app side** (T016–T022, T025–T027). This closes the double-count high (F01) without
   touching the database.
4. **Stop and validate**: run quickstart §4. This is a safe point to merge as PR 1.

### Incremental delivery

- **PR 2**: the US2 database migration (T023–T024) plus the pgTAP catch-alls (T046). Each needs the
  user's approval for rolnet-dev.
- **PR 3**: US4 (session, passwords, headers, cache).
- **PR 4**: US3 layout plus the US5 Playwright projects and overflow sweep.
- **PR 5**: the remaining US5 checks and the Phase 8 close-out.

## Notes

- Every task finishes with lint, typecheck, and the relevant tests green.
- Never edit a pushed migration, and never commit unless the user asks.
- UI changes use only the tokens in `app/globals.css` and the components in `components/ui/`. No hex
  colors.
- Read the relevant `node_modules/next/dist/docs/` guide before touching layouts, the proxy, or
  headers. This Next.js version is non-standard.
