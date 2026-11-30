# Implementation Plan: Page Skeleton Loading

**Branch**: `025-page-skeleton-loading` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/025-page-skeleton-loading/spec.md`

## Summary

Every screen route has a `loading.tsx` that re-exports one shared `PageLoading`, which renders only the words "Loading…" inside the app shell's main area. The plan replaces it with a small set of skeleton building blocks and one skeleton composition per page shape (list table, paged list, daily card board, detail, dashboard, sinking-fund views, documents panes, forbidden). Static headings (eyebrow and title) are real text so users know where they landed; data-dependent parts pulse. The Dashboard's existing in-page fallback and its route-level `loading.tsx` share one skeleton. Login and register render nothing in their `loading.tsx`, because the shared auth layout already shows the card. No schema, dependency or data-loading change.

## Technical Context

**Language/Version**: TypeScript, Next.js App Router (read `node_modules/next/dist/docs/` on `loading.tsx` and Suspense before coding, per AGENTS.md), React 19

**Primary Dependencies**: existing only: Tailwind tokens, shadcn `base-nova` `Card`/`Table`, `PageHeader`. Nothing added.

**Storage**: N/A (no migration, RLS or pgTAP)

**Testing**: Vitest (render each loading component; assert no "Loading…" text, one status, no interactive elements, placeholders `aria-hidden`), Playwright at 360 px (navigate with delayed responses; assert skeleton visible, no horizontal overflow, content replaces it)

**Target Platform**: Mobile-first web, Cloudflare Workers via vinext (`corepack pnpm check` must pass)

**Project Type**: Web application (single monolith)

**Performance Goals**: skeleton visible within 100 ms of a navigation tap (SC-002). It is static markup served by the route's `loading.tsx`, so no data is awaited.

**Constraints**: 360 px usable; no hex colors or arbitrary sizes (use tokens and existing spacing/size utilities); `motion-reduce` disables the pulse (DESIGN.md Motion section); skeletons carry no links, buttons or inputs

**Scale/Scope**: 17 `loading.tsx` files (15 screens plus `app/loading.tsx` and `forbidden`), 3 redirect-only routes untouched

## Constitution Check

| Principle | Result |
|---|---|
| I. Free tier | Pass. No new service or dependency. |
| II. Monolith | Pass. Presentational components inside the existing app. |
| III. Data integrity | N/A. No money, records or deletion touched. |
| IV. Mobile-first, plain language | Pass. Loading feedback that mirrors the real layout; must be checked at 360 px. |
| V. Compliance documents | N/A. |
| Workflow gates | No schema change, so no migration or pgTAP. DESIGN.md wins over generic skeleton advice. |

Post-design re-check: still passes; no dependency, data or new animation library (the existing `animate-pulse` idiom from the Dashboard fallback is reused).

## Project Structure

### Documentation (this feature)

```text
specs/025-page-skeleton-loading/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/skeleton-ui.md
└── tasks.md            # created by /speckit-tasks
```

### Source Code (repository root)

```text
components/ui/skeleton.tsx                  # NEW primitives: Skeleton (block), SkeletonText, SkeletonStat, SkeletonCard, SkeletonTableRows
components/ui/page-loading.tsx              # REPLACED by SkeletonPage wrapper (aria-busy + one sr-only status); old "Loading…" text removed
components/skeletons/list-skeletons.tsx     # NEW: ToolbarSkeleton, TablePageSkeleton, PagedListPageSkeleton
components/skeletons/board-skeletons.tsx    # NEW: DailyBoardSkeleton (units, remittances daily view)
components/skeletons/detail-skeletons.tsx   # NEW: DetailPageSkeleton variants (unit, driver, remittance, participant)
components/skeletons/dashboard-skeleton.tsx # NEW: DashboardSkeleton (moved from dashboard/page.tsx)
components/skeletons/sinking-fund-skeletons.tsx  # NEW: transactions view, participants view
components/skeletons/documents-skeleton.tsx # NEW: two-pane documents skeleton
app/**/loading.tsx                          # each re-points from PageLoading to its page-shaped skeleton (17 files)
app/(owner)/dashboard/page.tsx              # DashboardFallback replaced by DashboardSkeleton
tests/unit/skeletons.test.tsx               # NEW
tests/e2e/page-skeletons.spec.ts            # NEW
```

**Structure Decision**: presentational skeleton compositions live in `components/skeletons/`, primitives in `components/ui/` beside the other shared UI. One file per page family keeps each loading file a one-line re-export, as today.

## Design Notes

- **Shape per page** (from inspecting each page):
  - Table list pages (Units list view, Drivers, Expenses, Staff, Sinking-fund transactions): header, bordered card with toolbar (search bar, buttons), count line, header row plus 10 rows, pagination footer. Tables are `min-width 42rem` and scroll horizontally on phones in the real page; the skeleton uses a stacked-row layout that never overflows (FR-007).
  - Audit and Documents lists use the `PagedList` card of rows.
  - Daily board (Remittances and Units daily view): date control row, progress bar, grid `1 / md:2 / desk:4` of cards. Because the real view depends on `?view=` (not known to `loading.tsx`), Units and Remittances show the daily board for remittances and the owner's default list for units, matching each page's default.
  - Detail pages: back link, header with title bar, then summary tiles or a two-column grid and section tables. Participant, unit, driver and remittance each get their own variant.
  - Dashboard: four band headings (static text) with tiles, charts and panels.
  - Sinking fund: segmented toggle bar, five stat tiles, then card with toolbar and rows (default Transactions view); the Participants and Top views fall back to the same frame since `?view=` is not available to `loading.tsx`.
  - Documents: two panes (`lg:grid-cols-20`, 11 / 9) with titles, search row and rows; stacked on phone.
  - Forbidden: header text and one button-shaped bar.
- **Headings**: eyebrow and title are literal text copied from each page. Descriptions, counts and data-dependent titles are pulse bars. Copy drift is acceptable (eyebrow/title are stable) and a Vitest check compares skeleton titles with `lib/navigation/page-context.ts` where an entry exists.
- **Accessibility**: `SkeletonPage` renders `<section className="workspace" aria-busy="true">` with a single visually hidden `role="status"` text. Every placeholder is `aria-hidden`. No focusable elements.
- **Motion**: `animate-pulse` with `motion-reduce:animate-none`, colors `bg-brand-soft` and `bg-surface` as the Dashboard fallback already does.
- **Layout stability**: placeholders copy real heights (`h-11` toolbar controls, row heights from the table styles) so content replaces them without a visible jump (FR-009).
- **Auth**: `login/loading.tsx` and `register/loading.tsx` return `null`.
- **Dashboard double placeholder**: both route-level `loading.tsx` and the page's own `Suspense` fallback use the same `DashboardSkeleton`; they never render together because the route fallback is replaced once the page starts rendering.
- **In-page changes**: filter, search, paging and month changes are untouched (FR-011).

## Complexity Tracking

No constitution violations to justify.
