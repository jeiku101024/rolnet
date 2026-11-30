# Quickstart: Validating Page Skeleton Loading

## Prerequisites

- `corepack pnpm install`, then the dev server running with `NEXT_PUBLIC_DEMO_MODE=true` (`corepack pnpm dev`).
- Sign in as the owner and as a staff member (demo login).

## Automated checks

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e tests/e2e/page-skeletons.spec.ts
corepack pnpm check
```

Expected: all pass; the unit test finds no "Loading…" text and no interactive elements in any skeleton.

## Manual walkthrough (360 px viewport, throttled network)

1. Open DevTools, set the viewport to 360 px wide and the network to Slow 3G.
2. From the nav, open each page in the route table of [contracts/skeleton-ui.md](contracts/skeleton-ui.md) and its detail pages (a unit, a driver, a remittance, a participant).
3. Expect: a page-shaped skeleton appears at once, the heading shows real text, there is no horizontal scrolling, and no plain "Loading…" appears.
4. Expect the real content to replace the skeleton without the heading or main blocks visibly moving.
5. Open `/login` and `/register`; expect only the auth card, no "Loading…" below it.
6. Turn on reduced motion (OS setting or DevTools emulation); expect the skeleton to stay still.
7. Change a filter, search term or page on a list page; expect today's behavior, no skeleton rows (FR-011).
8. Switch to dark theme; expect readable placeholders.
