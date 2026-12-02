# Research: Security and Cross-Device Hardening (026)

**Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

Phase 0 was a read-only audit of the current code, done in three parallel passes. Pass 1 covered the
app layer: pages, routes, actions, and the proxy. Pass 2 covered the database: 91 migrations, RLS,
grants, and storage. Pass 3 covered inputs, headers, uploads, and layout. I re-checked R1 and R3 by
hand. Each decision below closes a finding. The full findings list is
[findings.md](findings.md), which is the FR-003 deliverable.

## R1 — Payment edits can double-count money (HIGH)

- **Finding**: `editDailyRemittance` (`app/actions/remittances.ts:120-150`) checks
  `expectedUpdatedAt` only when the notes change. It computes the payment change from a fresh read
  of the payments.
  - Two devices that both opened a card at ₱100 and both save ₱180 each add +₱80, each with its own
    `paymentKey`. The total becomes ₱260.
  - I confirmed this by reading the code.
- **Decision**: Every save starts with a guarded "touch" of the remittance:
  `update ... set notes = <value> where id = ? and updated_at = expectedUpdatedAt`. This touch runs
  even when the notes did not change. The update trigger bumps `updated_at`, so a second device
  holding the old version gets `STALE_RECORD` before any payment is written.
- **Rationale**: This needs no schema change and reuses the existing stale-record message and flow.
  The constitution's principle III multi-step clause is still met: the first write is atomic, and it
  serializes the money writes that follow.
- **Side effect, accepted**: the touch re-saves the notes even when they did not change. The update
  trigger then writes one extra business-audit row per card edit. That is acceptable for a family
  app, and it is honest: a save did happen. Touching only `updated_at` would log the same row, so it
  is no better.
- **Alternatives considered**:
  - A new `edit_daily_remittance` RPC that does everything in one transaction. It is cleaner, but it
    is a larger rewrite of a working flow, with new pgTAP tests.
  - Advisory locks. They cannot be reached through PostgREST without an RPC anyway.

## R2 — Demo mode makes everyone the owner if it is ever set in a live build (HIGH if mis-set)

- **Finding**: `lib/auth/guards.ts:18` returns an approved owner profile for every visitor when
  `NEXT_PUBLIC_DEMO_MODE=true`.
  - Several pages and actions still query Supabase with the visitor's real cookie.
  - The remittance, expense, and mileage actions do not refuse writes in demo mode.
  - CI builds with the flag on, but it runs `next dev` for e2e, and no workflow deploys.
- **Decision**:
  1. `build:vinext`, the deploy path, fails when `NEXT_PUBLIC_DEMO_MODE=true`. A tiny pre-build
     script does the check.
  2. At runtime, `demoMode` is forced off when `NODE_ENV === "production"` and the Supabase URL is
     not local, and the app logs a warning.
  3. Every write action calls the existing `guardDemo` pattern.
- **Rationale**: Two cheap layers protect against one bad environment variable. Demo e2e runs keep
  working because they use `next dev`.
- **Alternatives considered**: Deleting demo mode. That was rejected because it is used for UI tests
  and demos.

## R3 — Open redirect in the auth callback (MEDIUM)

- **Finding**: `app/api/auth/callback/route.ts:8`. `/\t/evil.com` resolves to `https://evil.com/`,
  which I confirmed in node. The route needs no `code`, so it works with no sign-in.
- **Decision**: Add one shared helper, `safeReturnPath(raw, origin)`, in `lib/auth/return-path.ts`.
  It:
  - rejects backslashes, control characters, and anything that does not start with a single `/`;
  - then resolves the path and requires the same origin;
  - otherwise falls back to `/`.

  The same helper powers the new return-to-page behavior after sign-in (FR-019e).

## R4 — Sessions never end (MEDIUM; spec FR-019e)

- **Finding**: The proxy refreshes the Supabase session on every request. The cookies use the
  `@supabase/ssr` defaults, which last about 400 days.
  - Supabase's own session time limit and inactivity timeout are paid-plan features (constitution
    principle I).
  - `config.toml` `[auth.sessions]` affects only the local stack.
- **Decision**: Add an app-level idle timer in `proxy.ts`:
  - **Cookie**: a first-party `rolnet_seen` cookie that is `HttpOnly`, `Secure` in production,
    `SameSite=Lax`, with `Max-Age` of 7 days.
  - **Each request with a session**: if the cookie is missing or expired, the proxy calls
    `auth.signOut()`, clears the auth cookies, and redirects to `/login?next=<current path>`.
  - **Refresh**: otherwise the cookie is refreshed, at most once every 12 hours, to limit
    `Set-Cookie` churn.
  - **Excluded**: `/api/cron/*` and static assets.
  - **Rollout effect**: the first deploy signs everyone out once. This is acceptable for one or two
    users, and quickstart notes it.
- **Alternatives considered**:
  - Supabase session settings, which are paid.
  - A `last_seen_at` column in `profiles`. That adds a database write per request, which is worse
    for the free tier and needs a migration.

## R5 — Password rules (MEDIUM; spec FR-019b)

- **Finding**: `app/actions/auth.ts:11,55` requires only `min(6)`. Local `config.toml` sets
  `minimum_password_length = 6`. Supabase's leaked-password check is a paid feature.
- **Decision**:
  - Registration requires `min(10).max(72)`. The 72-byte limit comes from bcrypt.
  - Registration rejects any password, compared case-insensitively, that appears in a bundled list of
    about 200 common passwords: `lib/auth/common-passwords.ts`, a plain array with no dependency.
  - Local `config.toml` sets `minimum_password_length = 10`.
  - A **manual step** in quickstart sets the same value in the hosted Supabase dashboard (Auth →
    Providers → Email), which is free.
  - Sign-in does not apply the new rule, so existing shorter passwords keep working.
- **Rate limiting**: The free built-in limits stay on. Local `[auth.rate_limit]
  sign_in_sign_ups = 30` is the default. The quickstart includes confirming them in the dashboard.
  No app-level lockout is added (clarification Q3).
- **Registration enumeration**: Registration always returns the same "check your email / wait for
  approval" message, even when the email already exists.

## R6 — Browser protection headers (MEDIUM; spec FR-018)

- **Finding**: `next.config.ts:24` ships `'unsafe-eval'` in production. The Next.js guide
  (`node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`) says only dev needs it,
  and a grep of the built `dist/client` found no `eval(` or `new Function(`. HSTS, Permissions-Policy,
  COOP, CORP, `object-src`, and `worker-src` are all missing.
- **Decision**: Build the CSP from one function in `lib/security/headers.ts`:
  - `'unsafe-eval'` only when `NODE_ENV === "development"`, because Playwright runs `next dev`.
  - Keep `'unsafe-inline'`, per clarification Q1, with the reason written in the spec.
  - Add `object-src 'none'`, `worker-src 'self' blob:`, and `upgrade-insecure-requests` (production
    only).
  - Add `Strict-Transport-Security: max-age=31536000; includeSubDomains`, in production only.
  - Add `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`.
  - Add `Cross-Origin-Opener-Policy: same-origin`.
- **Image compression worker**: `lib/uploads/compress-image.ts` sets `useWebWorker: false`, because
  the library would otherwise load its worker from cdn.jsdelivr.net.
- **Verification**: A new Vitest unit test checks the header builder. A Playwright smoke test against
  the vinext preview build checks that the headers reach both pages and `/_next/static` assets. The
  vinext README lists `headers()` as supported, but whether it covers static assets is unconfirmed.
  - If static assets don't get the headers, add `public/_headers`, which Workers Static Assets
    honors.

## R7 — Cached fleet pages after sign-out (MEDIUM; spec FR-019)

- **Finding**: API and download routes already send `no-store`. Pages rely on framework defaults.
  Sign-out is a server action that redirects, so the browser's back-forward cache can show old pages.
- **Decision**:
  - The proxy sets `Cache-Control: private, no-store` on every non-static response for a request that
    has a session. This also opts those pages out of the back-forward cache in Chrome.
  - The sign-out button finishes with `window.location.replace("/login")`, so the history entry is
    replaced and not pushed.

## R8 — Input bounds (MEDIUM/LOW; spec FR-011)

- **Findings**:
  - Server money schemas have no upper bound. `MAX_CENTAVOS` is enforced only on the client.
  - The database `amount > 0` checks have no cap, so near-maximum `bigint` values overflow
    `sum()::bigint` in reports.
  - `isoDate` regexes accept impossible dates such as Feb 31.
  - The `/api/v1` create and update paths use a field allowlist but no type or length validation.
  - Some actions don't parse `id` as a UUID.
- **Decisions**:
  - Add one shared `centavos` zod schema, `int().min(0 or 1).max(MAX_CENTAVOS)`, in
    `lib/validation/common.ts`, and use it in every money field.
  - Add a migration with `CHECK (amount_centavos <= 999999999)` on expenses, remittance payments, and
    sinking-fund transactions. The check uses `NOT VALID`, then `VALIDATE` after a pre-check query
    confirms no existing row is above the cap.
  - Replace the date regexes with `z.iso.date()`.
  - Map each `/api/v1` resource to its existing zod schema in `resource-config.ts`. Remove
    `lifecycle_status`, `superseded_by_id`, and `object_path` from the document create fields.
  - Parse `id` with `z.uuid()` in the expense, unit, and driver actions. In `crud.ts`, use
    `Object.hasOwn` and `readUuid` on every route.

## R9 — Uploads checked by real content (MEDIUM; spec FR-016)

- **Finding**: MIME is checked only by the declared type, and files upload directly to Storage.
- **Decision**:
  - **Client**: the browser reads the first 12 bytes and accepts only these headers: `%PDF-`, JPEG
    `FF D8 FF`, PNG `89 50 4E 47`, and `RIFF....WEBP`.
  - **Server**: before writing the record, the finalize action downloads the first 16 bytes of the
    stored object, using a signed URL with a `Range` request. It checks the same header and confirms
    the object exists and its size matches. On a mismatch, it removes the object and returns a
    plain-language error.
  - **Database**: a migration resets the documents bucket's `allowed_mime_types` (the old migration's
    `on conflict` path did not).

## R10 — Database hardening (MEDIUM/LOW)

All of these go in one migration, with pgTAP tests.

- **Forged "created by" and timestamps**: `set_audit_fields()` forces `created_by = auth.uid()` and
  `created_at = now()` on INSERT when `auth.uid()` is not null. On UPDATE it keeps the old `created_*`
  values.
- **Forged confirmation and absence actors**: the `driver_absences` and confirmation `*_by` columns
  are forced to `auth.uid()` by a trigger.
- **Missing unapproved-user guard**: add it to the `validate_mileage_reading` and
  `validate_driver_assignment` BEFORE triggers.
- **Soft-delete guard**: attach `guard_soft_delete_columns` to `unit_assignments`,
  `driver_absences`, and `driver_absence_confirmations`.
- **Revoke unneeded privileges**: revoke `insert` on `audit_events` and `truncate, references,
  trigger` on public tables from `authenticated`, including the default privileges.
- **Approval audit rows**: approve, reject, and status changes now write `entity_type = 'profiles'`.
- **New catch-all pgTAP checks** (FR-027):
  - every security-definer function granted to `authenticated` calls a caller check;
  - every security-definer function pins `search_path`;
  - every public table has RLS on;
  - `anon` has no table privileges;
  - no DELETE policies.
- **Allowed exceptions**: the specs allow staff to call some security-definer functions
  (`save_driver_absence`, `set_driver_role`, and the `sf_*` writes) that check `is_approved_user()`.
  These are documented as allowed, and the catch-all accepts `is_approved_user` /
  `sf_require_approved` as caller checks.

## R11 — Access rules versus existing design

- **Staff and owner pages**: Staff can open the drivers list, a driver's profile, and the units
  list. These pages sit under `(owner)/` and use `requireApprovedSession`, by design from feature
  012 FR-056.
  - **Decision**: keep that behavior and correct spec FR-002 to match. Write actions on those pages
    stay owner-only through `requirePermission` and RLS.
  - The owner confirmed on 2026-12-01 that staff keep this read-only access.
- **Unapproved users**: they are sent to `/login?error=<status>` with a plain-language message,
  not to `/forbidden`. This already meets "access not granted, no data". No change.
- **Staff approval actions**: `approveStaff`, `rejectStaff`, and `setStaffStatus` gain
  `requirePermission("manage_users")` and UUID parsing, and they show RPC errors.
- **Group layouts**: new `(operations)/layout.tsx` and `(owner)/layout.tsx` call
  `requireApprovedSession()` as a second net, so a future page without a guard is not public. This
  is combined with the FR-027 static check.
  - Per-page guards stay, because layouts don't re-run on client navigation between sibling pages.
- **Same-origin check**: `lib/auth/same-origin.ts` rejects POSTs with no `Origin` header.
- **Service-role client**: `lib/supabase/service.ts` gets `import "server-only"`.

## R12 — Phone and browser layout (spec FR-020–FR-026)

- **Date picker**: `components/ui/month-calendar.tsx:95` cells are about 362 px wide inside the
  popover, which is wider than the 360 px screen. Use `size-10` cells and tighter popover padding
  below `sm`.
- **Small selects**: `Select` in `form-field.tsx` and `list-search.tsx` use text under 16 px. Change
  them to `text-base md:text-sm`, so iOS doesn't zoom (best effort) and Android stays readable.
- **Confirm dialogs**: `alert-dialog.tsx` gets a max height and scrolling.
- **Small buttons**: primary `size="sm"` buttons in `summary-strip.tsx:29` and
  `driver-notices.tsx:77-79` change to the default size plus `touch-target`.
- **Screen height**: change `min-h-screen` / `h-screen` to `min-h-dvh` / `h-dvh` in `layout.tsx`,
  `app-shell.tsx`, and `sidebar.tsx`.
- **Playwright projects**: add an `android-chrome` project (Pixel 7 profile at 360×800, Chromium)
  and a `desktop-chrome` project at 1280×800. Keep the existing project.
- **Overflow check**: add one `no-horizontal-overflow.spec.ts` that visits every page route and opens
  the date picker and main dialogs at 360 px and 412 px. It asserts
  `scrollWidth <= innerWidth` (FR-027).

## R13 — Route-guard static check (FR-027)

- **Decision**: Add a Vitest test that globs `app/**/page.tsx` and `app/api/**/route.ts`.
  - It fails unless each file either calls one of `requireApprovedSession`, `requirePermission`,
    `requireOwner`, `apiContext`, or a known report guard, or is on an explicit public allowlist:
    login, register, forbidden, auth callback, cron with secret, and the redirect-only maintenance
    pages.
  - It's cheap, has no runtime cost, and names the file that fails.
- **Alternatives considered**: A Playwright crawl of every role. That is slow, and it can't reach
  real RLS in demo mode.

## Dependencies

No new runtime dependencies. Versions in use: next 16.4.6, @supabase/ssr 0.7, supabase-js 2.57,
zod 4. There are no SheetJS or exceljs packages; XLSX is hand-written, and text cells are
`inlineStr`, which spreadsheet programs never evaluate as formulas (FR-015 is already met). A one-time
`corepack pnpm audit --prod` runs before release (FR-028).
