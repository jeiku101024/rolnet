# Quickstart: Verify Landscape Layout

## Prerequisites

- `corepack pnpm install` done; `.env.local` set for demo mode (`NEXT_PUBLIC_DEMO_MODE=true`)
  as used by the existing e2e suite.
- Start the dev server: `corepack pnpm dev` (port 3000).

## Automatic checks

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
```

Expected: all pass, including the new `landscape` Playwright project (four phone viewports) and the
existing 360 px `mobile` project. No schema change, so `supabase test db` is not needed.

## Manual walkthrough (browser DevTools device toolbar or a real phone)

Use viewport sizes 740 x 360, 844 x 390, 915 x 412 and 956 x 440. The spec numbers (SC-001 to
SC-007) are the pass criteria.

1. **Shell (US1)**: open `/units?view=daily`. A slim icon rail is on the left, no wide sidebar, and
   the header is a thin bar. Scroll down: the header slides away; scroll up: it returns. Tap the
   rail's top button: the full menu opens with names, your name and role, and Logout.
2. **Rotation**: with a form half filled, rotate between portrait and landscape. The page and the
   typed values are unchanged.
3. **Forms (US2)**: assign a driver, record a remittance and a payment, add an expense, edit a
   driver. Short fields sit in two columns; with the keyboard open the focused field is visible and
   Save is reachable by scrolling the dialog.
4. **Lists (US3)**: Units daily and Remittances daily show 2 cards across at 740 px and 3 at 900 px
   and up. Dashboard figures show in a compact grid. No page scrolls sideways.
5. **Auth (US4)**: log out, open `/login`, focus the email field, and sign in without rotating.
6. **Regression**: repeat step 1 at 360 x 800 and at 1280 x 800. The layouts match what shipped before
   this feature (hamburger menu on phones, full sidebar on desktop).
7. **Themes and demo mode**: repeat steps 1 and 4 in dark theme and with the loading skeletons
   visible (throttle the network); skeleton columns match the loaded page.

## Real-phone acceptance (SC-007)

On an actual phone, complete the five daily tasks in landscape without rotating back. Record any
screen where rotating was needed as a defect.
