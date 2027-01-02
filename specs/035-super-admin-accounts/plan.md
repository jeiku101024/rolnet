# Implementation Plan: Super Admin Account Creation

**Branch**: `035-super-admin-accounts` | **Date**: 2027-01-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/035-super-admin-accounts/spec.md`

## Summary

One reserved super admin credential (username `jefmaejakerolnet`, password hash in private settings)
signs in on the existing login screen without touching Supabase Auth. It gets its own signed,
HTTP-only session cookie and can reach only `/settings/staff`, which shows an "Add account" form and
a list of all owner and staff accounts. Submitting the form calls Supabase's admin API (service-role,
server-only) to create a confirmed auth user carrying `app_metadata` that a new version of the
`handle_new_user` trigger turns into an approved owner or staff profile in the same transaction. Owners
keep the current approve/reject/deactivate page. Failed super admin logins are throttled in the
database because the app runs on stateless Workers.

## Technical Context

**Language/Version**: TypeScript, Next.js (this repo's version; read `node_modules/next/dist/docs/` before writing route, cookie, or proxy code per AGENTS.md), React, deployed with vinext to Cloudflare Workers.

**Primary Dependencies**: existing only: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, shadcn `base-nova` components. Password hashing and cookie signing use the Web Crypto API that Workers provide. No new package.

**Storage**: Supabase Postgres. One new migration: profile provisioning flag and relaxed approval constraints, replacement `handle_new_user`, a login-throttle table and three service-role-only functions. No table for the super admin itself.

**Testing**: Vitest (unit, integration), Playwright (e2e, 360 px), pgTAP (`supabase/tests`).

**Target Platform**: Mobile-first web app on Cloudflare Workers (free tier) plus Supabase free tier.

**Project Type**: Single web application (monolith).

**Performance Goals**: Login check under 1 s perceived; creating an account is one admin API call plus one trigger.

**Constraints**: Service-role key stays server-only; 360 px viewport; Workers PBKDF2 is capped at 100,000 iterations; no super admin password anywhere in the repo; demo mode never enables the super admin.

**Scale/Scope**: One super admin, a handful of owner and staff accounts, one new form, one extended page, one new migration.

## Constitution Check

*GATE: passes before research and again after design.*

| Principle | Result | Note |
|-----------|--------|------|
| I. Free-tier | Pass | No paid service. Secrets are Workers secrets; throttle uses the existing Postgres. |
| II. Monolith | Pass | Everything stays in the one Next.js app. No new service or queue. |
| III. Integrity and audit | Pass | Account creation is one atomic auth insert plus trigger (no multi-step write). Profile insert is audited by the existing audit trigger with a "provisioned by super admin" marker; no hard delete; timestamps come from existing triggers. No money involved. |
| IV. Mobile-first | Pass | Single-column form, plain-language errors, 360 px e2e check. |
| V. Compliance documents | Not applicable | |
| Workflow: migration + pgTAP | Pass | New migration with pgTAP; pushed migrations untouched. |
| Repo rule: new `public` functions | Pass | Throttle functions start with no EXECUTE for `anon`/`authenticated`; only `service_role` is granted, and the app reaches them only through the server-only client. |

No violations, so Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/035-super-admin-accounts/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── super-admin-interfaces.md
├── checklists/requirements.md
└── tasks.md             # created later by /speckit-tasks
```

### Source Code (repository root)

```text
supabase/
├── migrations/20270102000200_super_admin_provisioning.sql   # new
└── tests/rls/260_super_admin_provisioning.sql               # new (pgTAP)

lib/superadmin/                                              # new, server-only
├── config.ts        # reads SUPERADMIN_* settings; "configured?" check; disabled in demo mode
├── password.ts      # PBKDF2-SHA256 hash format, verify, constant-time compare
├── session.ts       # sign/verify HMAC cookie, read/set/clear, isSuperAdminSession()
├── throttle.ts      # calls the three throttle functions via the service client
├── accounts.ts      # listAccounts(), createAccount() using the admin API
└── schema.ts        # zod schema for the form (name, email, password >= 8, role)

lib/supabase/service.ts                  # comment updated; importers allowlist widened
lib/auth/guards.ts                       # super admin redirect; SessionKind helper
lib/auth/login-errors.ts                 # no new codes needed beyond form field errors
app/actions/auth.ts                      # signIn branch, signOut clears cookie
app/actions/super-admin.ts               # createAccountAction (new)
app/(auth)/login/page.tsx                # redirect an active super admin to /settings/staff
app/(owner)/settings/staff/page.tsx      # branch: super admin view vs owner view
components/auth/login-card.tsx           # field becomes "Email or username"
components/settings/add-account-form.tsx # new client form
components/settings/account-list.tsx     # new list for the super admin
scripts/hash-superadmin-password.mjs     # prints the SUPERADMIN_PASSWORD_HASH value
types/database.ts                        # hand-edit: provisioned_by_super_admin on profiles
eslint.config.*                          # allow service client in lib/superadmin/** only
.env.example, docs/DEVELOPMENT.md        # document the three settings (placeholders only)

tests/unit/superadmin-*.test.ts          # password, session, schema, throttle
tests/integration/super-admin-actions.test.ts
tests/e2e/super-admin-accounts.spec.ts
```

**Structure Decision**: Keep the repo's existing single-app layout. All super admin logic lives in
one new `lib/superadmin/` folder, so the only files allowed to use the service-role client are that
folder, the purge route, and `lib/supabase/service.ts`, and the lint rule stays narrow.

## Phase Outputs

- Phase 0: [research.md](research.md) (all decisions resolved, no open clarifications).
- Phase 1: [data-model.md](data-model.md), [contracts/super-admin-interfaces.md](contracts/super-admin-interfaces.md), [quickstart.md](quickstart.md).

## Open Items for the Owner

- **Session length**: now 7 days in the spec as well (ordinary Supabase sessions have no timer to
  copy; research R4). Say if you want it shorter.
- **Password strength**: the chosen super admin password is short and guessable. The throttle limits
  online guessing, but a longer password is still advised before production.
