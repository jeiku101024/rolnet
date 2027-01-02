# Tasks: Super Admin Account Creation

**Input**: Design documents from `/specs/035-super-admin-accounts/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/super-admin-interfaces.md, quickstart.md

**Tests**: Included. The repo requires lint, typecheck and tests to pass, plus pgTAP when the schema changes. Running pgTAP or pushing the migration to `rolnet-dev` needs the owner's OK first.

**Organization**: Grouped by user story. Story order: US1 (sign in) then US2 (create) then US3 (list and audit) then US4 (owner regression). US2 needs US1's session; US3 and US4 are small.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no unfinished dependency)
- Before any route, cookie or proxy code, skim the relevant guide in `node_modules/next/dist/docs/` (AGENTS.md).

---

## Phase 1: Setup

- [X] T001 Create the folder `lib/superadmin/` with empty module files `config.ts`, `password.ts`, `session.ts`, `throttle.ts`, `accounts.ts`, `schema.ts`, each starting with `import "server-only";` (except `schema.ts`, which is shared with the client form).
- [X] T002 [P] Add the three placeholders `SUPERADMIN_USERNAME=`, `SUPERADMIN_PASSWORD_HASH=`, `SUPERADMIN_SESSION_SECRET=` (no real values) with a server-only comment to `.env.example`.
- [X] T003 [P] Widen the service-client restriction in `eslint.config.mjs` (or the repo's eslint config file): add `lib/superadmin/**` to `ignores`, and change the rule message to "only app/api/cron routes and lib/superadmin may import it". Update the header comment in `lib/supabase/service.ts` to match.

---

## Phase 2: Foundational (blocks all stories)

- [X] T004 Write migration `supabase/migrations/20270102000200_super_admin_provisioning.sql` (use a function replacer if generating SQL via Node, because `$$` gets mangled). It must: add `profiles.provisioned_by_super_admin boolean not null default false`; drop and re-add `profiles_approval_fields_check` as `account_status <> 'approved' or (approved_at is not null and (approved_by is not null or provisioned_by_super_admin))` and `profiles_owner_status_check` as `role = 'owner' or account_status <> 'approved' or approved_by is not null or provisioned_by_super_admin`; `create or replace function public.handle_new_user()` (security definer, `set search_path = public`) so that when `raw_app_meta_data ->> 'provisioned_by' = 'super_admin'` and `raw_app_meta_data ->> 'provisioned_role'` is `owner` or `staff` it inserts role as given, `account_status 'approved'`, `approved_at now()`, `approved_by null`, `provisioned_by_super_admin true`, and otherwise behaves exactly as today (staff, pending; `user_metadata` never trusted for role or status).
- [X] T005 In the same migration, create `public.superadmin_login_throttle` (`key text primary key`, `failures integer not null default 0`, `window_started_at timestamptz not null default now()`, `locked_until timestamptz`), enable RLS with no policies, and add `security definer` functions `superadmin_throttle_status(p_key text) returns boolean`, `superadmin_throttle_fail(p_key text, p_limit integer) returns void` (15-minute window, lock for 15 minutes when failures reach the limit), and `superadmin_throttle_reset(p_key text) returns void`. Each: `set search_path = public`, first statement raises an error unless `auth.role() = 'service_role'` (caller check), `revoke all ... from public, anon, authenticated`, `grant execute ... to service_role` only. `superadmin_throttle_fail` also resets a row whose `window_started_at` is older than one day.
- [X] T006 Write pgTAP file `supabase/tests/rls/260_super_admin_provisioning.sql` (follow the numbering of `250_report_month_totals_rls.sql`): admin-style insert into `auth.users` with the `app_metadata` keys gives an approved `owner` or `staff` profile with `provisioned_by_super_admin` true and `approved_by` null; a normal sign-up carrying the same keys only in `raw_user_meta_data` stays `staff` and `pending`; an update that sets `approved` with null `approved_by` and the flag false is rejected; the last-approved-owner guard still fires; the audit event for the new profile has a null actor and contains no password; `anon` and `authenticated` cannot execute the three throttle functions or read the table, and a `security definer` call made as `authenticated` (if the grant were present) still raises the caller-check error; the throttle locks at the limit and `reset` clears it. Run it via the rollback wrapper against `rolnet-dev` only after asking. **Status: done. Migration pushed to rolnet-dev 2027-01-02; this file 17/17 after the push. Dry run of the rest of the suite with the migration: 66 of 69 files clean; the 3 failures (260_unit_name, 270_remittance_financials, 430_sinking_fund_reads) fail identically without the migration (clashes with real rolnet-dev data).**
- [X] T007 Hand-edit `types/database.ts` (do not regenerate): add `provisioned_by_super_admin: boolean` to the `profiles` Row, and optional to Insert and Update.
- [X] T008 [P] Implement `lib/superadmin/config.ts`: `getSuperAdminConfig()` returns `{ username, passwordHash, sessionSecret }` or `null` when any is missing or `demoMode` is true (import from `@/lib/demo/mode`); `isReservedUsername(input)` compares trimmed, case-insensitive, in constant time.
- [X] T009 [P] Implement `lib/superadmin/password.ts`: `verifyPassword(plain, stored)` for `pbkdf2-sha256$100000$<salt b64>$<hash b64>` using `crypto.subtle.deriveBits` and a constant-time compare. It is only called after the reserved username matched, so no dummy hash is needed.
- [X] T010 [P] Create `scripts/hash-superadmin-password.mjs`: prompts for a password (no echo where possible, or reads it from an argument), prints `pbkdf2-sha256$100000$<salt>$<hash>` in the format T009 reads, and prints a random 32-byte base64 value for `SUPERADMIN_SESSION_SECRET`. The script never writes files.
- [X] T011 [P] Implement `lib/superadmin/session.ts`: cookie name `rolnet_sa`; value `<expiresAtMs>.<hex HMAC-SHA256 of expiresAtMs>` signed with `sessionSecret`; `startSuperAdminSession()` sets it `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` on HTTPS, 7 days; `isSuperAdminSession()` returns true only for a valid, unexpired, constant-time-verified cookie and false when config is missing; `clearSuperAdminSession()` deletes it.
- [X] T012 [P] Unit tests in `tests/unit/superadmin-password-session.test.ts`: hash verify accepts the right password and rejects a wrong one and a malformed stored value; cookie accepts a fresh signature, rejects a tampered signature, an expired value, a missing secret, and demo mode; username compare ignores case and surrounding spaces.

**Checkpoint**: migration, helpers and their tests exist; user stories can start.

---

## Phase 3: User Story 1 - Super admin signs in with the reserved credential (Priority: P1) MVP

**Goal**: The reserved credential on the normal login opens Staff accounts and nothing else.

**Independent Test**: Log in with the reserved credential and reach `/settings/staff`; use a wrong password and get the generic message; open `/dashboard` and get sent back.

- [X] T013 [P] [US1] Implement `lib/superadmin/throttle.ts`: `isLocked(ipKey)` calls `superadmin_throttle_status` for the IP hash key and `global`; `recordFailure(ipKey)` calls `superadmin_throttle_fail` with limit 5 for the IP key and 20 for `global`; `recordSuccess(ipKey)` calls `superadmin_throttle_reset`. Use `createSupabaseServiceClient()`; `ipKey` is the SHA-256 hex of the `cf-connecting-ip` (fallback `x-forwarded-for`, then `unknown`) header.
- [X] T014 [US1] In `app/actions/auth.ts` `signIn`, before the email schema runs and only when `getSuperAdminConfig()` is non-null and `isReservedUsername(identifier)`: refuse with `failure("AUTH_FAILED", "Email or password is incorrect.")` when locked; verify the password; on a wrong password call `recordFailure` and return the same `AUTH_FAILED`; on success call `recordSuccess`, `startSuperAdminSession()` and `redirect("/settings/staff")`. Any other identifier that is not a valid email returns that same `AUTH_FAILED` (same code, message and shape, not `INVALID_INPUT`), so trying usernames reveals nothing (FR-003). Valid emails continue through the existing path unchanged. Keep the same-origin check first. Update `signOut` to also call `clearSuperAdminSession()`.
- [X] T015 [US1] Change the identifier field in `components/auth/login-card.tsx` from `type="email"` to text: label "Email or username", `autoComplete="username"`, `inputMode="email"`, same name `email` and same `defaultValue`. Adjust the placeholder or help text only if one exists. `INVALID_INPUT` copy in `lib/auth/login-errors.ts` stays as is.
- [X] T016 [US1] In `lib/auth/guards.ts`, make `requireApprovedSession()` redirect to `/settings/staff` when `isSuperAdminSession()` is true and there is no Supabase profile (call it before the `/login` redirect); `requirePermission()` inherits this. Export a small `isSuperAdmin()` wrapper if the pages need it.
- [X] T017 [US1] Update `components/navigation/group-guard.tsx` so a valid super admin session returns `null` (lets the staff page render) instead of redirecting, keeping every other behavior. Keep the comment explaining that page guards and row-level security still block fleet data.
- [X] T018 [US1] Update the three other `getSessionProfile` callers so a super admin session does not break them: `app/page.tsx` sends it to `/settings/staff`; `app/(auth)/login/page.tsx` redirects an active super admin to `/settings/staff`; `app/layout.tsx` shows no fleet navigation for a super admin (only the page and a Sign out control; reuse the existing sign-out component). Start by reading `app/layout.tsx` and the navigation components it renders, and note what they do with a missing profile, before editing.
- [X] T019 [US1] In `app/(owner)/settings/staff/page.tsx`, at the top, branch on `await isSuperAdminSession()`: render a new `SuperAdminAccounts` view (built in US2 and US3; for now a heading "Staff accounts" placeholder component `components/settings/account-list.tsx`) and skip `requirePermission("manage_users")` for that branch only; otherwise run the existing owner code unchanged.
- [X] T020 [P] [US1] Integration tests in `tests/integration/super-admin-login.test.ts` (mock the service client): right credential sets the cookie and redirects; wrong password and a locked key both return the identical `AUTH_FAILED`; five failures lock; an ordinary email login never calls the throttle; a random non-email username returns exactly the same result as the reserved username with a wrong password; with the settings missing or demo mode on, the reserved name is treated as an ordinary failed login.
- [X] T021 [P] [US1] Playwright test `tests/e2e/super-admin-accounts.spec.ts` (first part): with the three settings supplied to the test server, the reserved login lands on Staff accounts at 360 px; a wrong password shows the generic message; `/dashboard` and `/units` redirect back to Staff accounts; signing out clears access. **Status: written, needs a backend with the settings; not yet run.**

**Checkpoint**: US1 works alone. A super admin can sign in and is confined to Staff accounts.

---

## Phase 4: User Story 2 - Create an owner or staff account from a form (Priority: P1)

**Goal**: The super admin adds an active owner or staff account that can sign in immediately.

**Independent Test**: Create one owner and one staff through the form, sign in with each, confirm their access.

- [X] T022 [P] [US2] Implement `lib/superadmin/schema.ts` (zod, shared with the client): `displayName` trimmed, min 1, max 120; `email` valid email, lower-cased; `password` min 8 ("at least 8 characters, no other rules"); `role` enum `owner` or `staff` defaulting to `staff`. Export the inferred type and a helper that maps zod issues to `fieldErrors`.
- [X] T023 [US2] Implement `createAccount` in `lib/superadmin/accounts.ts`: call `createSupabaseServiceClient().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name }, app_metadata: { provisioned_by: "super_admin", provisioned_role: role } })`; map an "already registered" error to `email: ["This email is already in use."]`; map every other error to `CREATE_FAILED`. Never log or return the password.
- [X] T024 [US2] Create `app/actions/super-admin.ts` with `createAccountAction(previous, formData)` (`"use server"`): `assertSameOrigin()`, refuse in demo mode, require `isSuperAdminSession()` else `failure("FORBIDDEN", ...)` creating nothing, parse with T022, call T023, `revalidatePath("/settings/staff")`, and return `success(null, "Account created. Share the password with them directly.")`. On failure return the typed `displayName`, `email` and `role` (never the password) so the form refills.
- [X] T025 [US2] Build `components/settings/add-account-form.tsx` (client, `useActionState`, shadcn `base-nova` components and tokens only, no hex colors or arbitrary sizes): fields Full name, Email, Initial password (`autoComplete="new-password"`), Role as a two-option selector defaulting to Staff, a full-width "Add account" button using the existing `SubmitButton` pending state, field errors beside each field, a success notice, and the form clears on success. One column at 360 px.
- [X] T026 [US2] Render the form in the super admin view of `app/(owner)/settings/staff/page.tsx` above the list, with a short plain-language intro line ("Create owner or staff accounts. Share the password with them directly.").
- [X] T027 [P] [US2] Unit tests in `tests/unit/superadmin-schema.test.ts`: 7-character password rejected, 8 accepted, name over 120 rejected, bad email rejected, unknown role rejected, role defaults to staff.
- [X] T028 [P] [US2] Integration tests in `tests/integration/super-admin-actions.test.ts`: without the cookie the action returns `FORBIDDEN` and the admin API is never called; with it the admin API receives `email_confirm: true` and the exact `app_metadata`; a duplicate email gives the email field error; a second quick submit of the same email creates nothing new; the password never appears in the returned state.
- [X] T029 [US2] Extend `tests/e2e/super-admin-accounts.spec.ts`: as super admin create an Owner and a Staff (unique emails), see the success notice, then sign in as each and confirm the owner reaches the dashboard and the staff member reaches daily entry and is forbidden from `/settings/staff`; duplicate email and short password show their messages; the form is fully usable at 360 px with no horizontal scroll. **Status: written, not yet run.**

**Checkpoint**: US1 and US2 together deliver the core ask.

---

## Phase 5: User Story 3 - See who has accounts and what happened (Priority: P2)

**Goal**: The super admin sees every account, and owners can see who created it.

**Independent Test**: Create an account, see it listed with role and status, then see the audit entry naming the super admin.

- [X] T030 [US3] Add `listAccounts()` to `lib/superadmin/accounts.ts`: read `profiles` with the service client (`user_id, display_name, role, account_status, created_at, provisioned_by_super_admin`), `deleted_at is null`, newest first, capped at 200 rows.
- [X] T031 [US3] Replace the placeholder `components/settings/account-list.tsx` with a list using the existing `DataTable` and `StatusBadge` look: columns Name, Role, Status, Created; cards or a compact table that fits 360 px; an empty message "No accounts yet." No action buttons. Use it in the super admin branch of `app/(owner)/settings/staff/page.tsx`.
- [X] T032 [US3] Audit view, two steps. (a) Read `app/(owner)/audit/page.tsx`, `lib/audit/queries.ts` and how actors and entity types are shown today; confirm `profiles` insert events are listed and, if they are not, add them. (b) Label an event with a null `actor_user_id` on a `profiles` insert whose `changed_fields.provisioned_by_super_admin` is true as "Super admin"; a null actor that is not provisioned keeps its current label. Make the smallest change.
- [X] T033 [P] [US3] Tests: a unit test for the actor-label rule in `tests/unit/audit-actor-label.test.ts`; extend the Playwright spec so that after creating an account the super admin list shows it, and an owner's Audit page has an entry labelled "Super admin" with no password text. **Status: unit test passes; e2e part written, not yet run.**

**Checkpoint**: creation is verifiable and traceable.

---

## Phase 6: User Story 4 - Owners keep approving self-registrations (Priority: P3)

**Goal**: Nothing changes for owners, staff or public registration.

**Independent Test**: As owner, the staff page looks and works as before with no form; a new self-registration is still pending.

- [X] T034 [US4] Confirm by reading `app/(owner)/settings/staff/page.tsx` that the owner branch is byte-for-byte the previous behavior (no form, same list, same row actions), and that `registerStaff` in `app/actions/auth.ts` is untouched. Fix any drift found.
- [ ] T035 [P] [US4] Extend `tests/e2e/super-admin-accounts.spec.ts`: as an owner there is no "Add account" form and Approve/Reject/Deactivate still work on a pending registration; as staff `/settings/staff` is forbidden; registering on `/register` still yields a pending account. Run the existing `tests/e2e/staff-buttons.spec.ts` and `tests/e2e/foundation-auth.spec.ts` and the existing auth unit tests to prove no regressions.

---

## Phase 7: Polish and Cross-Cutting

- [X] T036 [P] Document the three settings, how to run `scripts/hash-superadmin-password.mjs`, the super admin role, the 7-day session, the throttle limits, and the accepted risks (a spoofed `x-forwarded-for` can rotate the per-IP key off Cloudflare, and sustained bad attempts can lock the real super admin out for 15 minutes) in `docs/DEVELOPMENT.md`; add the three secrets to the Cloudflare Workers secret list in the deployment notes there. Do not write the real password anywhere in the repo.
- [X] T037 [P] In `scripts/assert-no-demo-build.mjs`, also refuse the deploy build (exit 1 with a clear message) if any environment variable named `NEXT_PUBLIC_SUPERADMIN_*` exists, so the settings can never be exposed to the browser.
- [ ] T038 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`, `corepack pnpm check`. Then, with the owner's OK, apply the migration to `rolnet-dev` and run the full pgTAP suite through the rollback wrapper (the replaced `handle_new_user` and constraints touch existing tests).
- [ ] T039 Walk through every step of `specs/035-super-admin-accounts/quickstart.md` at a 360 px viewport (use Playwright, since a hidden Browser pane does not hydrate), then tick the results in a note at the end of that file.

---

## Dependencies and Order

- Phase 1 then Phase 2 (T004 to T007 are sequential; T008 to T012 are parallel and independent of the SQL).
- US1 needs Phase 2. US2 needs US1 (session and page branch). US3 needs US2 for data to show. US4 needs only the page branch from T019 and can run any time after US1.
- Within a story: helpers, then actions, then UI, then tests.

## Parallel Examples

- Phase 2: T008, T009, T010, T011 and T012 together while T004 to T007 are written.
- US1: T013 with T015; then T020 and T021 together.
- US2: T022 with T027; then T028 and T029 together after T024.

## Implementation Strategy

- **MVP**: Phase 1, Phase 2 and US1 only gives a working super admin login confined to Staff accounts. It is not useful alone, so ship US1 and US2 together as the first deliverable.
- **Increment 2**: US3 (list and audit label). **Increment 3**: US4 and Polish.
- Suggested pause points: after T007 (ask before applying the migration to `rolnet-dev`), and after T038.

## Notes

- Requirement map: FR-001/FR-002/FR-003/FR-015 = T008 to T014; FR-004 = T016 to T019; FR-005 to FR-008, FR-010 = T022 to T026; FR-009 = T024; FR-011 = T030, T031; FR-012 = T004, T032; FR-013/FR-014 = T034, T035; FR-016 = T025, T031.
- Constraints quoted from the data model: `provisioned_by_super_admin boolean not null default false`; password "at least 8 characters, no other rules"; `displayName` max 120 (matches `profiles.display_name` check `length(trim(display_name)) between 1 and 120`); throttle window 15 minutes, 5 per IP, 20 global.
