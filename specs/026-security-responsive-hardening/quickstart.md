# Quickstart: Validating 026 Security and Cross-Device Hardening

## Prerequisites

- You're on the `026-security-responsive-hardening` branch, and `corepack pnpm install` has been run.
- `.env.local` points at rolnet-dev. There is no local Supabase stack, so pgTAP runs against
  rolnet-dev through the rollback wrapper. **Ask the owner before running it.**
- One owner account, one approved staff account, and one pending account exist on rolnet-dev.

## 1. Standard gates (all must pass)

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
corepack pnpm check
```

`corepack pnpm test` includes the route-guard static test and the header, return-path, and password
unit tests. `test:e2e` runs the `mobile`, `android-chrome`, and `desktop-chrome` projects, including
the overflow sweep.

## 2. Database (after the owner approves)

Apply the new migration to rolnet-dev. Then run the pgTAP suite, including the new catch-alls and
the 026 tests, through the rollback wrapper described in `docs/DEVELOPMENT.md`. Expected result:
every test passes, and each catch-all returns empty.

## 3. Planted regressions (SC-007)

Each one must fail on the first run. Revert each one afterwards.

| Plant | Expected failure |
|-------|------------------|
| New `app/(owner)/tmp/page.tsx` with no guard | Route-guard test names `app/(owner)/tmp/page.tsx` |
| New `security definer` function granted to `authenticated` without a caller check | pgTAP catch-all lists it |
| A `w-96` box on the Remittances page | Overflow sweep names `/remittances` at 360 px |

## 4. Manual checks by role (SC-003, SC-004)

1. **Signed out**:
   - `/dashboard`, `/remittances`, and `/api/v1/units` redirect to sign-in, or return 401.
   - `/api/auth/callback?next=/%09/evil.com` lands on `/`.
2. **Pending user**: after a correct password, they stay on sign-in and see the "waiting for
   approval" message. No data appears.
3. **Staff**:
   - `/audit`, `/documents`, `/settings/staff`, and `/dashboard` are refused.
   - Calling `approveStaff` from the browser console fails.
4. **Double payment (R1)**:
   - Open the same remittance card on two devices at ₱100.
   - Set ₱180 on both and save on both.
   - The second device shows "Someone changed this remittance…", and the total stays ₱180.
5. **Huge amount**: send `amount_centavos = 99999999999` with a crafted request. It is rejected, and
   the dashboard still loads.
6. **Upload**: rename a `.txt` file to `.pdf` and upload it as a document. It is rejected with a
   plain message, and nothing is stored.

## 5. Session and sign-in

- **Idle sign-out**:
  - Delete the `rolnet_seen` cookie in DevTools, then reload any page. You land on
    `/login?reason=idle` with the 7-day message.
  - Sign in. You come back to the same page.
  - Open a remittance card, delete the cookie, and save. You land on the same sign-in message, and
    the card is unchanged.
- **Back after sign-out**: sign out, then press Back. No fleet page is shown.
- **Register**:
  - A 9-character password is refused.
  - `password123` is refused.
  - Registering an existing email shows the same reply as a new email.
- **Rollout note**: the first deploy signs everyone out once, because no one has a `rolnet_seen`
  cookie yet.

## 6. Manual Supabase dashboard settings (hosted project; free)

- Auth → Providers → Email → **Minimum password length = 10**.
- Auth → Rate Limits: confirm the defaults are on, including sign-ups/sign-ins at 30 per 5 minutes
  per IP.

## 7. Headers (production build)

```powershell
corepack pnpm build:vinext
```

Start the preview, then set `PLAYWRIGHT_BASE_URL` to the preview's address and run:

```powershell
corepack pnpm exec playwright test tests/e2e/headers-smoke.spec.ts
```

The build must **fail** if `NEXT_PUBLIC_DEMO_MODE=true`.

After deploying, an independent header check, such as securityheaders.com, should rate the app "A"
or better (SC-008).

## 8. Devices (SC-005, SC-006)

- **Real Android phone with Chrome**: go through every page. Open the date picker and each main
  dialog. Rotate to landscape. Focus fields and confirm the keyboard does not hide them.
- **Desktop Chrome at 1280 px**: go through every page.
- **Best effort**: do one pass of the main pages in Edge, Firefox, and Safari. Note only blocking
  bugs in [findings.md](findings.md).

## 9. Close-out

```powershell
corepack pnpm audit --prod
```

The audit must show no high or critical vulnerabilities (FR-028). Then update every row in
[findings.md](findings.md) to `fixed` or `deferred (reason)`, with 0 open critical, high, or
medium rows (SC-002).
