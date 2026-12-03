# Implementation Plan: Security and Cross-Device Hardening

**Branch**: `026-security-responsive-hardening` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/026-security-responsive-hardening/spec.md`

## Summary

A read-only audit found 31 items, listed in [findings.md](findings.md). None is critical and two are
high. This feature fixes every item rated critical, high, or medium, and most of the low items. It
does so inside the existing monolith, with no new runtime dependencies or paid services.

The work falls into four groups:

1. **App-layer fixes**
   - money concurrency (R1)
   - a demo-mode production lock (R2)
   - a safe return path (R3)
   - a 7-day idle sign-out (R4)
   - password rules (R5)
   - security headers (R6)
   - no-store caching (R7)
   - input bounds (R8)
   - upload content checks (R9)
   - guard tightening (R11)
2. **One database migration** with pgTAP tests (R8 caps, R10)
3. **Phone layout fixes** (R12)
4. **Lasting checks**
   - a static route-guard test
   - pgTAP catch-alls
   - Android Chrome and desktop Chrome Playwright projects
   - a 360 px / 412 px overflow sweep
   - a header smoke test against the vinext build

## Technical Context

**Language/Version**: TypeScript 5 (strict), SQL (PostgreSQL 15 via Supabase)

**Primary Dependencies**: Next.js 16.4.6 (non-standard; see AGENTS.md), vinext (Cloudflare Workers
build), @supabase/ssr 0.7, supabase-js 2.57, zod 4, shadcn `base-nova` UI. No new dependencies.

**Storage**: Supabase Postgres (RLS) plus Supabase Storage. The `receipts` and `documents` buckets
are private.

**Testing**: Vitest (unit and integration), Playwright (e2e), pgTAP (`supabase test db`). There is no
local Supabase, so pgTAP runs against rolnet-dev through the rollback wrapper, after asking the user
first.

**Target Platform**: Cloudflare Workers (vinext build). Clients are Chrome on Android and Chrome on
desktop. Other browsers are best effort.

**Project Type**: Single Next.js web application (monolith)

**Performance Goals**: No regression. Page caching is unchanged, because clarification Q1 kept inline
scripts allowed. The idle cookie is refreshed at most every 12 hours.

**Constraints**:
- free tier only
- 360 px minimum width
- integer centavos
- soft delete only
- migrations are append-only
- no hex colors or arbitrary sizes in components

**Scale/Scope**: 1 owner and up to about 3 staff. The review covers 19 pages, 8 route handlers, 13
action modules, and about 90 migrations.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Check | Result |
|-----------|-------|--------|
| I. Free-Tier | Adds no services. The paid Supabase features (session timebox, leaked-password check) are replaced by app-level equivalents (R4, R5). | Pass |
| II. Monolith | Everything stays in the one app and one database: a proxy change, helpers, and one migration. | Pass |
| III. Data Integrity | R1 closes a double-count. R8 caps amounts. R10 stops forged actor and timestamp fields. R1 follows the multi-step clause: the first write is atomic and serializes the rest. No hard deletes: R10 drops the receipts delete policy. | Pass (improves) |
| IV. Mobile-First | R12 fixes 360 px overflow and small touch targets. Acceptance runs at 360 px and 412 px on Android Chrome. Error messages stay plain language. | Pass (improves) |
| V. Documents | R9 strengthens document upload checks. Expiry tracking is unchanged. | Pass |
| Workflow: migrations | One new migration, with pgTAP tests. No pushed migration is edited. | Pass |
| CLAUDE.md: definer functions need an owner check | The existing `is_approved_user()` definer functions that staff are allowed to call are documented as accepted exceptions (F31, R10). The new catch-all test enforces that every definer function has *some* caller check. | Pass, with a documented exception |

The post-design re-check gives the same results. The design added no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/026-security-responsive-hardening/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0: audit decisions R1–R13
├── findings.md          # FR-003 findings list (status updated during implement)
├── data-model.md        # Phase 1: schema/constraint changes + finding record
├── quickstart.md        # Phase 1: validation guide
├── contracts/
│   ├── http-headers.md  # response headers per path class
│   ├── session-and-auth.md  # idle sign-out, return path, password, registration replies
│   └── checks.md        # automatic checks (static guard test, pgTAP catch-alls, overflow sweep)
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
proxy.ts                               # idle sign-out, no-store for signed-in responses (R4, R7)
next.config.ts                         # uses lib/security/headers.ts (R6)
scripts/assert-no-demo-build.mjs       # NEW: blocks vinext build with demo flag (R2)
lib/
├── security/headers.ts                # NEW: CSP + header builder (R6)
├── auth/return-path.ts                # NEW: safeReturnPath (R3)
├── auth/common-passwords.ts           # NEW: ~200 common passwords (R5)
├── auth/same-origin.ts                # reject missing Origin (R11)
├── auth/guards.ts                     # demo off in production (R2)
├── demo/mode.ts                       # production lock (R2)
├── supabase/middleware.ts             # idle cookie + sign-out (R4)
├── supabase/service.ts                # import "server-only" (R11)
├── validation/common.ts               # NEW/extended: centavos, isoDate, uuid schemas (R8)
├── domain/resource-config.ts, crud.ts # per-resource zod, hasOwn, readUuid (R8)
└── uploads/                           # magic-byte sniff, compress worker off (R9, R6)
app/
├── (operations)/layout.tsx            # NEW: requireApprovedSession net (R11)
├── (owner)/layout.tsx                 # NEW: requireApprovedSession net (R11)
├── (auth)/login + actions             # ?next= return path, password rules (R3, R5)
├── api/auth/callback/route.ts         # safeReturnPath (R3)
└── actions/                           # remittances (R1), auth (R5, R11), expenses/documents (R9), demo guards (R2)
components/
├── ui/month-calendar.tsx, popover.tsx, alert-dialog.tsx, form-field.tsx, list-search.tsx (R12)
├── sinking-fund/summary-strip.tsx, drivers/driver-notices.tsx (R12)
└── app-shell / sidebar / sign-out button (R7, R12)
supabase/
├── config.toml                        # minimum_password_length = 10 (R5)
├── migrations/2026120100xxxx_security_hardening.sql   # NEW (R8 caps, R10)
└── tests/rls/1xx_security_hardening.sql + catch-alls  # NEW pgTAP
tests/
├── unit/security-headers.test.ts, return-path.test.ts, passwords.test.ts, route-guards.test.ts  # NEW
├── integration/...remittance-concurrent-edit.test.ts  # NEW (R1)
└── e2e/no-horizontal-overflow.spec.ts, headers-smoke.spec.ts, idle-signout.spec.ts  # NEW
playwright.config.ts                   # + android-chrome, desktop-chrome projects
```

**Structure Decision**: The existing single-app layout is unchanged. New code goes into the existing
`lib/` subfolders, and there is one new folder, `lib/security/`.

## Delivery Phases

There are five pull requests, matching "Incremental delivery" in [tasks.md](tasks.md).

1. **PR 1, Money and access (P1)**: Setup, shared schemas, US1 (R2, R11), and the app side of US2
   (R1, R8, R9). This closes both high findings.
2. **PR 2, Database hardening (P1)**: one migration covering R8 caps and R10, plus pgTAP catch-alls.
   Ask before running pgTAP against rolnet-dev.
3. **PR 3, Session, passwords, headers, cache (P2)**: US4 (R3, R4, R5, R6, R7).
4. **PR 4, Phone layout (P2)**: US3 (R12), plus the new Playwright projects and the overflow sweep.
5. **PR 5, Close-out**: the remaining US5 checks, finding statuses, `pnpm audit --prod` (FR-028),
   and the real-phone walkthrough.

## Owner Decision

- **F30** (decided 2026-12-01): staff keep read-only access to the Drivers list, driver profiles,
  and the Units list, as designed in feature 012. Spec FR-002 now says so. Changes on those pages
  stay owner-only. No code change.

## Complexity Tracking

No constitution violations to justify.
