# Interface Contracts: Super Admin Account Creation

## Private settings (server only, never `NEXT_PUBLIC_*`)

| Name | Meaning |
|------|---------|
| `SUPERADMIN_USERNAME` | Reserved username (`jefmaejakerolnet`). Compared trimmed and case-insensitive. |
| `SUPERADMIN_PASSWORD_HASH` | `pbkdf2-sha256$100000$<salt>$<hash>` produced by `scripts/hash-superadmin-password.mjs`. |
| `SUPERADMIN_SESSION_SECRET` | At least 32 random bytes, base64. Signs the session cookie. |

If any is missing, or demo mode is on, the super admin is disabled: login behaves as today and the
staff page never shows the super admin view. `.env.example` carries placeholders only.

## Login (`signIn`, `app/actions/auth.ts`)

- Input: `email` field (now "Email or username") and `password`.
- If identifier equals the reserved username and the super admin is configured:
  1. If the IP key or `global` is locked: return `AUTH_FAILED` (same message as a wrong password).
  2. Verify password. Wrong: record a failure for both keys, return `AUTH_FAILED`.
  3. Right: reset the IP key, set cookie `rolnet_sa`, redirect to `/settings/staff`.
- Otherwise, if the identifier is not a valid email: return `AUTH_FAILED` (same message and shape as a wrong password), so nothing distinguishes the reserved name.
- Otherwise: the existing Supabase path, unchanged.
- Failure copy and codes: unchanged (`AUTH_FAILED`, `INVALID_INPUT`); nothing reveals the reserved name.

## Session cookie `rolnet_sa`

`<expiresAtMs>.<hex HMAC-SHA256 of expiresAtMs>`; `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` on
HTTPS, 7 days. Valid only if the signature matches and the time has not passed. Cleared by `signOut`.

## Create account (`createAccountAction`, `app/actions/super-admin.ts`)

- Guards, in order: same-origin check, demo-mode refusal, `isSuperAdminSession()`. Anyone else gets `FORBIDDEN` and nothing is created (FR-009).
- Input (`FormData`): `displayName` (1 to 120 chars after trim), `email` (valid email, lower-cased), `password` (at least 8 chars), `role` (`owner` or `staff`).
- Success: `ok: true`, message "Account created. Share the password with them directly." The page list refreshes.
- Field errors (`fieldErrors` keyed by field): `displayName`, `email`, `password`, `role`. Duplicate email: `email: ["This email is already in use."]`.
- Any other failure: `ok: false`, code `CREATE_FAILED`, plain message "Could not create the account. Check the details and try again." The typed values (not the password) are returned to refill the form.
- Side effect: one call to the Auth admin API with `email_confirm: true` and the `app_metadata` in data-model.md; profile and audit row are created by the database trigger.

## Staff accounts page (`/settings/staff`)

| Viewer | Sees |
|--------|------|
| Super admin | "Add account" form, list of all owner and staff accounts (name, role, status, created date). No approve/reject/deactivate controls. |
| Owner | Existing pending/approve/reject/deactivate list for staff. No form. |
| Staff, signed out | Existing behavior: forbidden or login redirect. |

Form layout at 360 px: one column, labels above inputs, full-width submit button, password field
`autocomplete="new-password"`, role as a two-option selector defaulting to Staff.

## Guards

- `requireApprovedSession()` and `requirePermission()`: a valid super admin cookie redirects to `/settings/staff`.
- `/login`: a valid super admin cookie redirects to `/settings/staff`.
- Database: the super admin has no Supabase session, so row-level security denies every fleet table.

## Database (new migration `20270102000200_super_admin_provisioning.sql`)

See [data-model.md](../data-model.md): new profile column and constraints, replacement
`handle_new_user`, `superadmin_login_throttle`, and the three `service_role`-only functions.
