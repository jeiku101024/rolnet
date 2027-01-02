# Data Model: Super Admin Account Creation

## Changed: `public.profiles`

| Column | Type | Rule |
|--------|------|------|
| `provisioned_by_super_admin` | `boolean not null default false` | New. True only for accounts created through the super admin form. |

Constraint changes (new migration replaces both by drop and re-add):

- `profiles_approval_fields_check`: `account_status <> 'approved'` **or** (`approved_at is not null` and (`approved_by is not null` **or** `provisioned_by_super_admin`)).
- `profiles_owner_status_check`: `role = 'owner'` **or** `account_status <> 'approved'` **or** `approved_by is not null` **or** `provisioned_by_super_admin`.

`handle_new_user()` (replaced, same signature):

- If `raw_app_meta_data ->> 'provisioned_by' = 'super_admin'` and `raw_app_meta_data ->> 'provisioned_role'` is `owner` or `staff`: insert the profile with that role, `account_status = 'approved'`, `approved_at = now()`, `approved_by = null`, `provisioned_by_super_admin = true`.
- Otherwise: unchanged (staff, pending). `user_metadata` is never trusted for role or status.

State: a provisioned account starts `approved`. It later follows the existing owner-controlled transitions (approved to deactivated and back). The existing last-approved-owner guard still applies.

## New: `public.superadmin_login_throttle`

| Column | Type | Rule |
|--------|------|------|
| `key` | `text primary key` | SHA-256 hex of the client IP, or the literal `global`. |
| `failures` | `integer not null default 0` | Failures in the current window. |
| `window_started_at` | `timestamptz not null default now()` | Window start; a window lasts 15 minutes. |
| `locked_until` | `timestamptz` | Set when the limit is hit. |

Not business data: holds no person, no money, no password, so soft delete does not apply. RLS is on
with no policies, so only the service role reaches it. Rows older than one day are replaced on next
use.

Functions (security definer, `set search_path = public`, EXECUTE revoked from `public`, `anon`, `authenticated`; granted to `service_role`):

Each function also checks its caller and raises an error unless the JWT role is `service_role` (repo rule for security-definer functions).

- `superadmin_throttle_status(p_key text) returns boolean` : true when locked now.
- `superadmin_throttle_fail(p_key text, p_limit int) returns void` : opens or extends the window, increments, locks 15 minutes at the limit.
- `superadmin_throttle_reset(p_key text) returns void` : clears the row after a successful login.

## Not stored: the super admin

| Item | Where it lives |
|------|----------------|
| Username | `SUPERADMIN_USERNAME` (private setting) |
| Password hash | `SUPERADMIN_PASSWORD_HASH` (private setting) |
| Cookie signing secret | `SUPERADMIN_SESSION_SECRET` (private setting) |
| Session | Signed cookie `rolnet_sa` with an expiry; no server record |

## Audit

Insert into `profiles` is audited by the existing trigger: `actor_user_id` is null, `changed_fields` holds the new row including `role` and `provisioned_by_super_admin = true`. No password, hash, or token is in the row. The audit screen shows "Super admin" for a null actor on a provisioned profile.
