# Contract: Automatic Checks (FR-027, SC-007; R10, R12, R13)

Each check must fail on a planted regression, and its failure message must name the culprit.

## 1. Route-guard static test — `tests/unit/route-guards.test.ts` (Vitest)

- **Scope**: every `app/**/page.tsx`, `app/**/layout.tsx` under `(owner)` and `(operations)`, and
  `app/api/**/route.ts`.
- **Pass rule**: the file text contains at least one of the following, or the route is in
  `PUBLIC_ROUTES`:
  - `requireApprovedSession(`
  - `requirePermission(`
  - `requireOwner(`
  - `apiContext(`
  - `reportsGuard(` (`lib/reports/http.ts`)
  - `authorized(` (cron)
- **`PUBLIC_ROUTES`**:
  - `app/(auth)/login/page.tsx`
  - `app/(auth)/register/page.tsx`
  - `app/forbidden/page.tsx`
  - `app/page.tsx` (redirect only)
  - `app/api/auth/callback/route.ts`
  - `maintenance` pages (redirect only)
- **Failure message**: `"<path> has no access guard. Add one or list it in PUBLIC_ROUTES with a reason."`
- **Server actions**: in every exported async function in `app/actions/*.ts` except sign-in and
  register, a guard call must come before the first `.from(`, `.rpc(`, or `.storage`. Otherwise the
  test fails with `"<file>#<function> writes before checking access."`
  - This is what makes a form save after the 7-day sign-out write nothing.

## 2. pgTAP catch-alls — `supabase/tests/rls/1xx_security_catchalls.sql`

| Assertion | Query core |
|-----------|-----------|
| A definer function callable by `authenticated` has a caller check | `pg_proc` in `public`, `prosecdef`, `has_function_privilege('authenticated', oid, 'execute')`, `prosrc !~ '(require_owner|is_owner|is_approved_user|sf_require_approved)\('`, excluding RLS helpers → `is_empty` |
| A definer function pins `search_path` | `prosecdef and coalesce(array_to_string(proconfig, ','), '') !~ 'search_path'` → `is_empty` |
| Every public table has RLS | `pg_class` `relkind='r'`, `relnamespace='public'::regnamespace`, `not relrowsecurity` → `is_empty` |
| `anon` has no table privileges | `has_table_privilege('anon', oid, 'select,insert,update,delete,truncate')` → `is_empty` |
| No DELETE policies | `pg_policies where schemaname='public' and cmd='DELETE'` → `is_empty` |
| No TRUNCATE for `authenticated` | `has_table_privilege('authenticated', oid, 'truncate')` → `is_empty` |

The existing `120_function_execute_rls.sql` test, which checks that `anon` has no EXECUTE, stays.

## 3. Overflow sweep — `tests/e2e/no-horizontal-overflow.spec.ts` (Playwright)

- **Projects**: `android-chrome` (Chromium, Pixel 7 profile, 360×800) and a 412×915 variant.
- **Visits**: every page route, plus the open date picker on Remittances and Expenses, and the main
  dialogs: add expense, edit remittance card, add document, and add a sinking-fund deposit.
- **Assertion**: `document.documentElement.scrollWidth <= window.innerWidth`. The failure names the
  route or dialog.
- **The same spec also checks**:
  - long values (FR-026)
  - 200% root font size on two pages (FR-023)
  - that every interactive element has an accessible name (FR-024)

  See T049 in [tasks.md](../tasks.md).

## 4. Header smoke — `tests/e2e/headers-smoke.spec.ts`

This test is defined in [http-headers.md](http-headers.md). It runs only when `PLAYWRIGHT_BASE_URL`
points at a vinext preview build. Otherwise it is skipped, and the skip reason is printed.

## Playwright projects (`playwright.config.ts`)

| Name | Device | Viewport |
|------|--------|----------|
| `mobile` (existing) | iPhone 13 profile | 360×800 |
| `android-chrome` (new) | Pixel 7 profile (Chromium) | 360×800 |
| `desktop-chrome` (new) | Desktop Chrome | 1280×800 |
