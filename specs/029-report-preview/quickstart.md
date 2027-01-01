# Quickstart: Validating Report Preview

Runs against the `:3000` live dev server (`corepack pnpm dev`; demo mode if `NEXT_PUBLIC_DEMO_MODE=true`). No migration or database change is involved.

## Automated

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
corepack pnpm check
```

Expected: all pass. New tests cover the sheet-to-preview converter, the two `view=json` routes, preview-vs-workbook consistency for all four reports, the card's preview states, and the e2e scenarios below.

## Walkthrough (360 px first, then desktop)

1. **Remittances** (spec Story 1)
   - Open the download overlay. Both Preview and Download .xlsx show.
   - Preview Monthly, All units. Check the title band, step through every sheet, and compare a unit sheet and the summary against the downloaded file.
   - Back: choices are as left. Change to Weekly, Preview again: no stale figures.
   - Single unit with no remittances: the "no data" line shows, Back works.
   - Press Download from the preview: file name and figures match.
2. **Sinking fund standings** (Story 2): Preview a past month and the current month. Check "as of" date, ranking, "Overdue" word and color, totals row. Sign in as a non-owner: the button is absent, and `GET /api/sinking-fund/standings?month=YYYY-MM&view=json` returns 403.
3. **Expenses** (Story 3): Preview a month with an empty unit and an archived unit with expenses. Sheet order is natural (ROLNET-2 before ROLNET-10); the empty unit shows "No expenses for …" and total 0.
4. **Year-end distribution** (Story 4): In a distribution's details, press Preview and compare with the table in the dialog and the file.
5. **Consistency and states** (Story 5)
   - At 360 px, only the table area scrolls sideways; the page does not.
   - Escape, Close and outside click close it and return focus to the opening button.
   - Throttle the network: buttons show pending and cannot be pressed twice.
   - Stop the server route (or go offline): Preview shows the error with Retry and keeps selections.
   - Dark mode: legible, Overdue still readable.
6. **Yearly, All units** (about 100 sheets, `report-benchmark` fixture): preview opens in under 5 seconds; switching sheets is immediate.

## Done when

All automated checks pass and steps 1 to 6 pass at 360 px and at desktop width, with the preview matching the downloaded file for every report tested (SC-001).

## Run log (2026-12-21)

- Automated: `eslint app components lib tests` 0 errors (2 existing warnings in unrelated files); `tsc --noEmit` clean outside the stale `.next/types`; Vitest 105 files, 744 tests pass.
- E2E (Playwright, demo mode, Chromium at 360 px): all new preview scenarios pass on Remittances (Daily and List), Sinking fund (both views), Expenses and the year-end distribution: Preview, Back, Download from the preview, failed preview with Retry, no sideways scrolling, Escape returns focus.
- Not caused by this feature: two older tests in `download-overlay.spec.ts` ("has an accessible button" tooltip check and "keeps focus inside") fail on touch-emulated devices. They fail the same way with this feature's component changes reverted. The WebKit `mobile` project also fails the new Escape/focus-return checks here, which I did not investigate; the Chromium run passes them.
- `corepack pnpm check` prints vinext setup instructions (vinext is not configured in this checkout), and `build:vinext` was not run.
- Not done: the manual walkthrough on a real phone and in dark mode beyond the existing dark-token test, and the owner/client walkthrough (SC-007).
