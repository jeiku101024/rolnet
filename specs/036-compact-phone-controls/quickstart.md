# Quickstart: Compact Phone Controls

1. `corepack pnpm dev` (demo mode is fine: `NEXT_PUBLIC_DEMO_MODE=true`).
2. Open Units, Drivers, Expenses, Remittances at 360 × 640 and 320 × 640 (browser device mode).
3. Check: one toolbar row; Add is a plus icon named "Add …"; search is wider; no horizontal scroll.
4. Tap Filters: bottom sheet opens; pick a date and a status; Apply: badge shows the count, chips appear, list updates; Reset clears; Escape/outside tap closes without applying.
5. Units: "Show archived" is inside the sheet. Drivers: availability preview link sits on the summary line.
6. Expenses/Remittances: ⋯ menu opens the report overlay.
7. Widen to 768 px: labelled Add and inline filters return.
8. Run `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test && corepack pnpm test:e2e`.
