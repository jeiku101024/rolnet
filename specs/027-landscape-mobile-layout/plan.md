# Implementation Plan: Landscape Layout on Mobile Devices

**Branch**: `027-landscape-mobile-layout` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/027-landscape-mobile-layout/spec.md`

## Summary

Add one new layout mode, **compact height**, that turns on for any screen 500 px tall or less
(FR-001). In that mode the signed-in shell swaps the 16 rem sidebar for an always-visible 4 rem
icon rail, shrinks the header to 2.5 rem and hides it while scrolling down, tightens page spacing,
widens dialogs and puts short form fields in two columns, and lets card pages use two columns from
740 px and three from 900 px. Everything is CSS-first (a Tailwind `short` variant plus a few
utility classes in `app/globals.css`), with one small client hook where CSS alone cannot decide
(which navigation component to render, and header hide-on-scroll). No data, schema, dependency or
permission changes. Portrait phone and desktop layouts stay as they are.

Research decisions are in [research.md](research.md). UI contract: [contracts/layout-modes.md](contracts/layout-modes.md).

## Technical Context

**Language/Version**: TypeScript 5, React 19.3, Next.js 16.4 (App Router; vinext/Cloudflare Workers build)

**Primary Dependencies**: Tailwind CSS 4 (CSS-first config in `app/globals.css`), `@base-ui/react`
(Dialog, Popover, Tooltip), `lucide-react`, shadcn `base-nova` components in `components/ui/`. No new dependencies.

**Storage**: N/A (presentation only; no database or migration changes)

**Testing**: Vitest + Testing Library (hooks and components), Playwright (new `landscape` project at
four phone viewports, plus the existing 360 px `mobile` project as the regression guard)

**Target Platform**: Phone and desktop browsers (Chrome/Android, Safari/iOS), installed as a web app; light and dark themes

**Project Type**: Web application (single Next.js monolith)

**Performance Goals**: Rotation re-layout with no reload and no visible jump (FR-006); no extra network requests

**Constraints**: Works at 360 px portrait and desktop unchanged (FR-019); touch targets stay at the
existing `--space-touch` size (FR-010, FR-020); no hex colors or arbitrary sizes in components
(CLAUDE.md); `short` threshold is 500 px height (FR-001)

**Scale/Scope**: About 8 shared components, 1 stylesheet, 3 grid call sites, 5 form groups, 1 auth
layout, 1 new Playwright project and spec, 3 unit tests. About 25 routes verified at four viewports.

## Constitution Check

*GATE: passed before Phase 0 and again after Phase 1 design.*

| Principle | Result |
|-----------|--------|
| I. Free-Tier Sustainability | Pass. No new service or dependency; CSS and existing libraries only. |
| II. Monolithic Simplicity | Pass. One app, no new infrastructure. CSS-first, one tiny hook, reuse of the existing Sheet for the expanded menu rather than a new component. |
| III. Data Integrity and Auditability | Not affected. No money, records, timestamps or deletes touched. |
| IV. Mobile-First, Human-Centered Operations | Strengthens it: phones in landscape become fully usable. 360 px portrait remains the baseline and is re-tested. Labels stay plain language; the rail has visible labels on demand (expand) and accessible names on every icon. |
| V. Compliance Document Lifecycle | Not affected (Documents pages only gain the same layout rules). |
| Quality gates | Acceptance includes a phone viewport walkthrough (extended to landscape). No schema change, so no migration or pgTAP. |

No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/027-landscape-mobile-layout/
├── plan.md              # This file
├── research.md          # Phase 0: decisions and alternatives
├── data-model.md        # Phase 1: no stored data; client UI state only
├── quickstart.md        # Phase 1: how to verify
├── contracts/
│   └── layout-modes.md  # Phase 1: variants, utilities, hooks, test hooks
├── checklists/requirements.md
└── tasks.md             # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── globals.css                       # `short` variant, rail/header tokens, short-mode spacing, .board-grid, .field-grid, safe-area
├── layout.tsx                        # viewport export: viewport-fit=cover, keyboard resizes content
└── (auth)/layout.tsx                 # short: top-aligned, smaller logo

hooks/
├── use-compact-height.ts             # NEW: matchMedia (max-height: 500px), SSR-safe
└── use-hide-on-scroll.ts             # NEW: scroll direction, honours focus and reduced motion

components/
├── navigation/
│   ├── app-shell.tsx                 # short header: 2.5 rem, hide on scroll, no logo, no trigger text
│   ├── app-sidebar.tsx               # compact header in the expanded panel
│   ├── navigation-rail.tsx           # NEW: icon rail (tooltips, active state, expand button, logout)
│   └── navigation-items.tsx          # unchanged logic; shared icon/label source
├── ui/
│   ├── sidebar.tsx                   # render rail when compact height, Sheet for expanded, desktop aside otherwise
│   ├── dialog.tsx, sheet.tsx         # dvh max height, sticky header, wider panel in short mode
│   ├── popover.tsx, dropdown-menu.tsx# collision padding and available-height limits (date picker, menus)
│   └── page-header.tsx               # smaller title block in short mode (via tokens, no API change)
├── remittances/daily-view.tsx        # grid -> .board-grid
├── units/assignment-view.tsx         # grid -> .board-grid
├── skeletons/board-skeletons.tsx     # grid -> .board-grid (no layout jump, FR-018)
└── forms/*.tsx                       # field groups -> .field-grid (+ .field-wide for notes)

tests/
├── unit/use-compact-height.test.ts
├── unit/use-hide-on-scroll.test.ts
├── unit/navigation-rail.test.tsx
└── e2e/landscape-layout.spec.ts      # NEW Playwright project "landscape": 740x360, 844x390, 915x412, 956x440

playwright.config.ts                  # add "landscape" project
DESIGN.md                             # document the compact-height mode, rail and header rules
```

**Structure Decision**: Single Next.js project. New code is limited to two hooks, one rail
component and one e2e spec; everything else edits existing shared components so that every page
inherits the behaviour without per-page work.

## Design Overview

1. **One switch.** `@custom-variant short (@media (max-height: 31.25rem))` (500 px) in `globals.css`
   gives every component a `short:` prefix. `hooks/use-compact-height.ts` reads the same media
   query for the two places that must choose which component to render. The threshold lives in
   one CSS value and one TS constant (checked equal by a unit test).
2. **Navigation (FR-003, FR-004).** In compact height, `Sidebar` renders `NavigationRail`
   (4 rem wide, full height, sticky, scrolls internally if items overflow). Each item is an icon
   link with an accessible name and a tooltip (hover/focus). The rail's top button opens the
   existing left `Sheet` with the full labeled menu, user name and role, and Logout, which is the
   "expand on demand" behaviour and the way touch users see labels. Before hydration the desktop
   aside is hidden by CSS (`short:hidden`) and the rail is shown by CSS, so a landscape phone never
   flashes the wide sidebar.
3. **Header (FR-002, FR-005).** In compact height the header is 2.5 rem, contains only the
   date/time and theme toggle, and slides up when the user scrolls down and back when scrolling
   up. It always shows while it contains keyboard focus, when the page is at the top, and for
   users with reduced motion (no slide, simple show/hide).
4. **Spacing (FR-015).** Under `short`, `--space-page-x`, `--space-section-y`, workspace padding,
   page-header gaps and card padding drop one step. Text sizes and `--space-touch` do not change.
5. **Dialogs, sheets, pickers (FR-007 to FR-009, FR-011).** Dialog and Sheet panels size to
   `100dvh` minus a safe margin, keep the title row sticky, and scroll their own body. The
   viewport is declared as `interactive-widget=resizes-content`, so the keyboard shrinks the
   layout and the dialog with it; a small focus handler scrolls the active field into view on
   browsers that do not resize (iOS Safari). Popovers and menus get collision padding and an
   available-height limit. Native `<select>` lists are drawn by the phone's operating system and
   are already screen-fitted there; they are left alone.
6. **Forms (FR-010).** A `.field-grid` utility is one column by default and two columns at
   `short` (and at `sm`, matching today). `.field-wide` spans both. Dialog panels widen to
   `max-w-2xl` at `short` so two columns have room. Existing `sm:grid-cols-2` groups migrate to it.
7. **Cards (FR-012, FR-013).** `.board-grid` replaces the three copies of
   `grid-cols-1 md:grid-cols-2 desk:grid-cols-4`: 1 column by default, 2 from 740 px and 3 from
   900 px at `short`, otherwise the current 2 at 768 px and 4 at 1200 px. Dashboard summary
   grids reuse the same utility family.
8. **Auth pages (FR-017).** The auth layout stops vertically centering at `short`, shrinks the
   logo and padding, and lets the page scroll with the keyboard open.
9. **Safe areas (FR-016).** `viewport-fit=cover` plus `env(safe-area-inset-left/right)` padding on
   the rail and the content shell keeps content out from under notches.
10. **Tests (FR-021).** A new Playwright `landscape` project runs a spec at the four spec
    viewports: no sideways scroll on every main route, the rail is visible and the sidebar is not,
    header hides on scroll down and returns on scroll up, card column counts, a tall dialog fits
    and its Save is reachable, the 19-driver picker, and login with a focused field. The existing
    360 px project and a new 1280 px desktop smoke check guard against regressions (SC-006).

## Risks and Mitigations

- **Short desktop windows now get the rail** (a result of FR-001 as clarified). Mitigated by documenting it in DESIGN.md and the spec assumptions; the `short` threshold is one value if the owner wants it changed.
- **First-paint flash on rotate/load.** Mitigated with CSS-first rules; the hook only corrects the rendered component after hydration.
- **iOS keyboard behaviour** differs from Android. Mitigated by the focus-visibility handler; verified on a real phone in the final walkthrough (SC-007).
- **Dialogs with many fields** (documents) could stay taller than a 360 px screen. They scroll inside with a sticky title; the Save button is reachable by scrolling, which satisfies FR-007. A sticky action footer is a possible follow-up, not part of this feature.

## Complexity Tracking

No constitution violations to justify.
