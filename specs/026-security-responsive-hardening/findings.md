# Findings List — 026 Security and Cross-Device Hardening

This is the single findings list required by FR-003. Each row gives the severity, where the problem
is, what is wrong and the possible harm, the fix (with the research decision that covers it), and
the status. Status starts as **open** and changes to **fixed** or **deferred (reason)** during
implementation.

There are no critical findings.

| # | Sev | Where | What's wrong and the possible harm | Fix | Status |
|---|-----|-------|------------------------------------|-----|--------|
| F01 | High | `app/actions/remittances.ts` `editDailyRemittance` | When two devices raise the same payment at the same moment, both increases are saved, so money is counted twice. | Guarded version touch before any payment write (R1) | fixed |
| F02 | High (if mis-set) | `lib/auth/guards.ts`, demo mode | If the demo flag is on in a live build, every visitor is treated as the owner. | Block the flag at build time, turn it off in production, and add a demo guard to every write (R2) | fixed |
| F03 | Medium | `app/api/auth/callback/route.ts` | Open redirect: a link on ROLNET's own address can forward people to a phishing site. | `safeReturnPath` helper (R3) | open |
| F04 | Medium | proxy and Supabase cookies | Sign-ins never expire, so a lost phone stays signed in. | Sign out after 7 days of no use (R4) | open |
| F05 | Medium | `app/actions/auth.ts` | The minimum password is 6 characters, and registration can reveal whether an email already has an account. | At least 10 characters, a common-password list, and the same reply for every registration (R5) | open |
| F06 | Medium | `next.config.ts` | The production security policy allows `eval`. HSTS, Permissions-Policy and COOP headers are missing. | Header builder (R6) | open |
| F07 | Medium | pages and sign-out | After sign-out, the Back button can show cached fleet pages. | `no-store` on signed-in responses, and replace the history entry on sign-out (R7) | open |
| F08 | Medium | `lib/validation/*`, DB checks | Money amounts have no upper limit, so one huge entry can break the dashboard and report totals. | Shared money schema with a maximum, plus DB `CHECK` limits (R8) | partly fixed: app limits in place; database caps wait for the migration (T023) |
| F09 | Medium | `lib/domain/crud.ts`, `/api/v1` | The API accepts values of any type or length, and document versioning can be bypassed. | Validate each resource with its zod schema and trim the document fields (R8) | fixed |
| F10 | Medium | uploads | Files are checked by the type they claim, not by their actual content. | Check the file header in the browser and on the server, and fix the bucket's allowed types (R9) | partly fixed: file content checked in the browser and on the server; bucket allowed types wait for the migration (T023) |
| F11 | Medium | `set_audit_fields()` | The "created by" field and timestamps can be forged on insert. | Force them in the trigger (R10) | open |
| F12 | Medium | `components/ui/month-calendar.tsx` | The date picker is about 362 px wide, so it overflows a 360 px phone. | Smaller cells and less padding (R12) | open |
| F13 | Medium | `form-field.tsx`, `list-search.tsx` | Select boxes use text smaller than 16 px. | `text-base md:text-sm` (R12) | open |
| F14 | Low | `app/actions/auth.ts` staff approval | Approval actions rely on the database check alone, and their errors are not shown. | Add a `requirePermission` check and surface errors (R11) | fixed |
| F15 | Low | `(owner)`, `(operations)` | There is no group-level guard, so a future page that forgets its own check would be public. | Group layouts plus the static guard test (R11, R13) | partly fixed: group layouts added; static guard test waits for T045 |
| F16 | Low | `lib/auth/same-origin.ts` | The same-site check passes when the `Origin` header is missing. | Reject missing `Origin` (R11) | fixed |
| F17 | Low | `lib/supabase/service.ts` | The admin-key module is missing `server-only`. | Add the import (R11) | fixed |
| F18 | Low | `validate_mileage_reading`, `validate_driver_assignment` | Unapproved users can probe data through these triggers' error messages. | Unapproved-user guard (R10) | open |
| F19 | Low | `driver_absences`, confirmations | The "confirmed by" and "cancelled by" fields can be forged. | Force them to the real user in a trigger (R10) | open |
| F20 | Low | `unit_assignments`, absences tables | The soft-delete guard trigger is missing, so a soft delete might slip past RLS (unverified). | Attach the guard (R10) | open |
| F21 | Low | table grants | `authenticated` keeps unneeded rights: insert on `audit_events`, plus truncate, references and trigger on public tables. | Revoke them (R10) | open |
| F22 | Low | profile approval functions | Approval events are filed under the wrong type in the audit trail. | Use `entity_type = 'profiles'` (R10) | open |
| F23 | Low | receipts storage | The owner can hard-delete a receipt file that a record still points to. | Drop the delete policy (R10) | open |
| F24 | Low | `isoDate` regexes, action IDs | Impossible dates like Feb 31 and non-UUID IDs pass validation and end in a generic error. | `z.iso.date()`, `z.uuid()`, `Object.hasOwn` (R8) | fixed |
| F25 | Low | idempotent inserts | A retry that arrives at the same moment shows an error instead of the first saved result. No money is doubled. | Re-read the saved row by key on a duplicate-key error (R8) | fixed |
| F26 | Low | `finalizeReceiptUpload`, mileage upsert | Saving here doesn't check for changes made by someone else, so it can overwrite them. | Pass `expectedUpdatedAt` (R8) | fixed |
| F27 | Low | `alert-dialog.tsx`, primary `sm` buttons, `min-h-screen` | Long dialogs run off the screen, some main buttons are smaller than 44 px, and pages jump when the phone's address bar shows or hides. | Layout fixes (R12) | open |
| F28 | Low | `compress-image.ts` | The image compressor tries to load a worker from a CDN, which the security policy blocks. | `useWebWorker: false` (R6) | open |
| F29 | Low | tests | There is no Android Chrome or desktop test run, and the production headers are never tested. | New Playwright projects and a header smoke test (R6, R12) | open |
| F30 | Info | `(owner)/drivers`, `units` | Staff can view the drivers and units lists, by design from feature 012. This differs from the clarified access rules (FR-002). | The owner kept read-only staff access on 2026-12-01, and spec FR-002 was updated (R11) | fixed (no code change) |
| F31 | Info | `sf_*`, `save_driver_absence`, `set_driver_role` | These functions let any approved user act. Staff are meant to use them, but CLAUDE.md asks for an owner check. | Document as allowed exceptions (R10) | open |

## Checked and OK

- **Anonymous visitors**: they have no table or function access, and an existing pgTAP test checks
  this.
- **Row-level security**: it is on for every table, every policy requires an approved user, and
  there are no DELETE policies.
- **Profiles and audit trail**: staff cannot change their own role or approval, and the audit trail
  is owner-read-only and cannot be changed.
- **API errors**: every API error maps to a fixed plain message, and data responses send
  `private, no-store`.
- **v1 API**: each request has its fields allowlisted, its sort and filter fields allowlisted, and
  its page size capped, and writes require If-Match.
- **Spreadsheet exports**: text is written as inline strings, so it can never run as a formula. There
  is no CSV export.
- **HTML injection**: the only `dangerouslySetInnerHTML` is the static theme script.
- **Stored files**: storage buckets are private, have size limits, and give links that expire after
  300 seconds.
- **Secrets**: no `.env` file is tracked, and only safe values are public.
- **Scheduled cleanup endpoint**: its secret is compared in constant time.
- **Download routes**: they are owner-guarded, send `no-store`, and take file names from the server.
- **Tables on phones**: tables are wrapped so they scroll sideways inside their own box.

## Baseline (T002, 2026-12-02, branch 026 from main 327c3f2)

- `corepack pnpm typecheck`: passes.
- `corepack pnpm exec eslint app components lib tests proxy.ts next.config.ts`: 0 errors, 2 warnings (an unused `_previousState` in `app/actions/auth.ts` and a `window.location.assign` in `components/forms/demo-login-form.tsx`).
- Plain `corepack pnpm lint` also scans the untracked `.claude/worktrees/` copy and reports about 778 errors there. Those are not project code. Run the narrower command above, or delete that folder.
- `corepack pnpm test`: 89 files, 655 tests, all pass.
