# Quickstart: Validating Super Admin Account Creation

Prerequisites: the migration is applied to the database you test against (ask before pushing to
`rolnet-dev`; see the no-local-Supabase note), and `NEXT_PUBLIC_DEMO_MODE` is not `true`.

## 1. Configure the private settings

```powershell
node scripts/hash-superadmin-password.mjs
```

The script asks for the password and prints the `SUPERADMIN_PASSWORD_HASH` value. Put these three in
`.env.local` (never committed):

```text
SUPERADMIN_USERNAME=jefmaejakerolnet
SUPERADMIN_PASSWORD_HASH=<printed value>
SUPERADMIN_SESSION_SECRET=<32+ random bytes, base64>
```

## 2. Automated checks

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e -g "super admin"
```

pgTAP (`supabase/tests/rls/super_admin_provisioning.test.sql`) runs through the rollback wrapper against `rolnet-dev` after asking first.

## 3. Manual walkthrough (phone width, 360 px)

1. Open `/login`, enter `jefmaejakerolnet` and the wrong password: the generic "Email or password is incorrect" message appears.
2. Enter the right password: you land on Staff accounts with the Add account form and the account list. No fleet navigation works.
3. Open `/dashboard` and `/units` by address: each sends you back to Staff accounts.
4. Add an Owner (name, email, password of 8+ characters): success message, new row in the list as Owner, Approved.
5. Add a Staff account the same way; submit the same email again: "This email is already in use", nothing added.
6. Try a 7-character password and a missing name: each field shows its own message and keeps the other entries.
7. Sign out, sign in as the new owner with their email: dashboard opens; Staff accounts shows the owner view without the form. Sign in as the new staff: daily entry opens; `/settings/staff` is forbidden.
8. As the owner, open Audit: there is an entry for each new account showing "Super admin" as the actor and no password.
9. Fail the super admin password 5 times: the 6th attempt with the right password is still refused until the lock ends (15 minutes); ordinary owner logins keep working.
10. Register a new person on `/register`: still pending, owner can approve as before.

Expected outcome: every step behaves as written, matching SC-001 to SC-006 in the spec.
