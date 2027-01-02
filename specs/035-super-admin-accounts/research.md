# Research: Super Admin Account Creation

All unknowns from the Technical Context are resolved below.

## R1. How the super admin authenticates without Supabase

- **Decision**: Compare the typed username (trimmed, case-insensitive) and password with private settings `SUPERADMIN_USERNAME` and `SUPERADMIN_PASSWORD_HASH`. On a match, set a signed session cookie. The login action checks the super admin first, and only then falls back to Supabase sign-in.
- **Rationale**: Matches the clarified requirement (no database record, credential only in private settings). The super admin never gets a Supabase JWT, so row-level security denies it every fleet table even if a page guard were missed.
- **Alternatives**: A hidden database account flagged as super admin (rejected in clarification). A Supabase user with a special claim (rejected: it is a Supabase account).

## R2. Password storage and comparison

- **Decision**: Store `pbkdf2-sha256$100000$<salt b64>$<hash b64>` in `SUPERADMIN_PASSWORD_HASH`, created by `scripts/hash-superadmin-password.mjs`. Verify with `crypto.subtle.deriveBits` and a constant-time compare. Compare the username in constant time too. Always run the hash, even when the username is wrong, so timing does not reveal the reserved name.
- **Rationale**: The repo and the settings file never hold the plain password. Web Crypto works on Workers and Node. Workers cap PBKDF2 at 100,000 iterations, so that is the value used.
- **Alternatives**: bcrypt/argon2 packages (new dependency, Workers compatibility risk). Plain password in settings (rejected: a leak of the settings gives the password directly).

## R3. Super admin session cookie

- **Decision**: Cookie `rolnet_sa`, value `<expiry ms>.<HMAC-SHA256 hex>` signed with `SUPERADMIN_SESSION_SECRET`. Flags: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` when the request is HTTPS. `isSuperAdminSession()` verifies signature and expiry with constant-time compare. Sign-out deletes it.
- **Rationale**: Stateless, so it works on Workers without a session table. Signing prevents forging; HttpOnly keeps it from scripts. Same-origin check on every action covers cross-site posts.
- **Alternatives**: Server-side session table (more moving parts for one user). Supabase custom JWT (would look like a Supabase login).

## R4. Session length

- **Decision**: Fixed 7-day expiry from sign-in, with no sliding renewal.
- **Rationale**: The clarified answer is "same as ordinary logins". Supabase free-plan sessions persist until sign-out (no time-box setting), so there is no shorter ordinary value to copy. 7 days bounds the risk of a lost device and is long enough for occasional use. Flagged in plan.md for the owner to adjust.
- **Alternatives**: Match Supabase cookie lifetime (about a year, too long for a credential that creates owners). 30 minutes (not chosen in clarification).

## R5. Creating the account atomically

- **Decision**: Call `auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name }, app_metadata: { provisioned_by: "super_admin", provisioned_role: "owner" | "staff" } })` with the service-role client. A new `handle_new_user` reads `raw_app_meta_data` and inserts the profile as approved with the chosen role in the same transaction as the auth user.
- **Rationale**: One insert, so there is no half-created account to clean up and no hard delete (Constitution III). `app_metadata` can only be set by the admin API; public sign-up cannot set it, so it is safe to trust (pgTAP proves a normal sign-up carrying the same keys in `user_metadata` stays pending staff). A duplicate email is refused by Auth, which also covers double submits (FR-010).
- **Alternatives**: Create the user, then update the profile with a second call (two writes, a partial-failure window). A security-definer SQL function that inserts into `auth.users` directly (bypasses Auth's password hashing; fragile).

## R6. Approval constraints with no approver

- **Decision**: Add `profiles.provisioned_by_super_admin boolean not null default false`. Replace `profiles_approval_fields_check` and `profiles_owner_status_check` so `approved_by` may be null only when that flag is true.
- **Rationale**: The existing constraints require an approving user id, and the super admin has no user id. The flag keeps the rule strict for every other path and makes provisioned accounts identifiable in audit and lists.
- **Alternatives**: Set `approved_by` to the new user's own id (misleading history). Drop the constraints (loses protection).

## R7. Audit trail

- **Decision**: The existing audit trigger on `profiles` already writes an `insert` event with the new row as changed fields and a null actor (service role has no `auth.uid()`). Because the row carries `provisioned_by_super_admin = true`, the audit page shows "Super admin" as the actor when `actor_user_id` is null and that flag is set. Passwords are never in the row.
- **Rationale**: Meets FR-012 without a second write or a new audit table.
- **Alternatives**: A separate `super_admin_events` table (duplicates audit). Write the event from app code (a second, unatomic write).

## R8. Throttling failed super admin logins

- **Decision**: New table `superadmin_login_throttle(key text primary key, failures int, window_started_at timestamptz, locked_until timestamptz)` and functions `superadmin_throttle_status(key)`, `superadmin_throttle_fail(key)`, `superadmin_throttle_reset(key)`. Keys: a hash of the client IP, and the constant key `global`. Limits: 5 failures per 15 minutes per IP, 20 per 15 minutes globally; when locked the attempt is refused with the same generic message. Only attempts whose identifier equals the reserved username are counted, so ordinary logins are unaffected. Functions are `security definer`, granted to `service_role` only.
- **Rationale**: FR-015. Workers have no shared memory between requests, so the counter must live in the database. Ordinary logins are already limited by Supabase Auth; this gives the bypass path equivalent protection. The global cap stops distributed guessing at a cost of a short lockout for the real super admin.
- **Alternatives**: In-memory counter (resets per isolate, useless on Workers). Cloudflare rate-limit rules (outside the repo, not testable here).

## R9. Login screen and form input

- **Decision**: Change the login identifier field from `type="email"` to text with label "Email or username", `autoComplete="username"`, `inputMode="email"`. Branch in `signIn` before the email schema runs. Ordinary accounts still need a valid email; the existing error copy is kept.
- **Rationale**: FR-002. Browsers reject a non-email in an email input, so the type has to change.
- **Alternatives**: A separate super admin login page (rejected in the spec: one login screen).

## R10. Keeping the super admin out of fleet pages

- **Decision**: `requireApprovedSession()` redirects a super admin session to `/settings/staff`. `GroupGuard` (layout net) lets a super admin pass so the staff page itself does not redirect-loop; every fleet page keeps its own guard, and the data layer denies the super admin anyway (no Supabase JWT). `/settings/staff` checks `isSuperAdminSession()` first and renders the super admin view.
- **Rationale**: Three layers: page guard, server actions guard (`requirePermission`), and row-level security. The staff page is the one allowed page.
- **Alternatives**: Path check inside `GroupGuard` (brittle, layouts do not see the pathname).

## R11. Service-role client usage

- **Decision**: Widen the lint `no-restricted-imports` allowlist from `app/api/cron/**` to also include `lib/superadmin/**`. Nothing else may import `lib/supabase/service.ts`.
- **Rationale**: The admin API needs the service key. Confining it to one folder keeps the rule meaningful and reviewable.
- **Alternatives**: Import it from the action file (spreads the key's reach).

## R12. Demo mode and environments

- **Decision**: `lib/superadmin/config.ts` returns "not configured" in demo mode and when any of the three settings is missing; the login then behaves exactly as today and the super admin page never renders. `.env.example` lists placeholders only.
- **Rationale**: Spec edge case (credential not configured) and the existing demo-mode safety rule.

## R13. Types

- **Decision**: Hand-edit `types/database.ts` to add `provisioned_by_super_admin` (memory note: that file is hand-maintained, not regenerated).
