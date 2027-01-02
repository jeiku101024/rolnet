# Implementation Plan: Compact Phone Controls

**Branch**: `036-compact-phone-controls` | **Date**: 2027-01-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/036-compact-phone-controls/spec.md`

## Summary

Presentation-only change to the shared list toolbar. On phones (below the `sm` breakpoint) the toolbar
becomes one row: a wide search field, a Filters icon button with a count badge, an optional "more" (⋯)
menu, and an icon-only Add button. The filter panel (date choices plus every other filter, including
"Show archived") opens as a bottom sheet with Apply and Reset. Active filters show as small chips. The
record count, summary links and Sort share one slim line. From `sm` up, the current inline layout stays
with text labels, only tidied and smaller. Almost all work lands in `components/ui/list-controls.tsx`,
`components/ui/paged-list.tsx`, `components/ui/sheet.tsx` and the three Add dialogs' triggers.

## Technical Context

**Language/Version**: TypeScript, Next.js (this repo's version; read `node_modules/next/dist/docs/` before touching client/server component boundaries, per AGENTS.md), React.

**Primary Dependencies**: existing only: `@base-ui/react` (Dialog, Menu, already wrapped in `components/ui/sheet.tsx` and `dropdown-menu.tsx`), `lucide-react`, Tailwind tokens from `app/globals.css`. No new package.

**Storage**: N/A. No migration, no data change. URL query parameters for search, filters and sort stay exactly as they are.

**Testing**: Vitest (unit: chip/badge counting helpers), Playwright e2e at 360 px and 320 px (toolbar fits, sheet opens/applies/resets, icon button names and 44 px targets, first row visible), existing accessibility-mobile spec extended.

**Target Platform**: Mobile-first web app on Cloudflare Workers via vinext.

**Project Type**: Single web application (monolith).

**Performance Goals**: Opening the sheet feels instant (no network call); applying filters costs the same single navigation as today.

**Constraints**: 360 px minimum (320 px must not overflow); tap targets ≥ 44 px (`--space-touch`); tokens only, no hex or arbitrary sizes; no new component or animation library; reduced-motion respected; dark mode.

**Scale/Scope**: One shared toolbar, three Add dialogs, Remittances and Expenses download buttons, Units/Drivers page extras, about nine list pages using the shared toolbar.

## Constitution Check

*GATE: passes before research and again after design.*

| Principle | Result | Note |
|-----------|--------|------|
| I. Free-tier | Pass | No service or package added. |
| II. Monolith | Pass | Client component changes only. |
| III. Integrity and audit | Not applicable | No data, money or schema touched. |
| IV. Mobile-first | Pass | This feature is the mobile-first improvement; 360 px and 320 px e2e checks. |
| V. Compliance documents | Not applicable | Documents page only gets the same toolbar if it already uses it. |
| Repo rules (DESIGN.md) | Pass | Existing shadcn `base-nova` Sheet/Menu/Button, tokens only. |

No violations, so Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/036-compact-phone-controls/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/toolbar-ui.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
components/ui/
├── list-controls.tsx     # phone toolbar row, Filters sheet, chips, slim summary Sort
├── paged-list.tsx        # action/secondary slots in the search row; count + sort + aside on one line
├── sheet.tsx             # add side="bottom" variant (drag-free, max height, safe-area padding)
├── add-button.tsx        # NEW: icon-only on phones, labelled from sm; accessible name always
└── list-search.tsx       # drop the reserved right padding when no text; keep Clear as an icon on phones
components/reports/download-report-button.tsx  # controlled open so the "more" menu can open the same overlay
components/units/add-unit-dialog.tsx, components/drivers/add-driver-dialog.tsx,
components/expenses/expense-dialog.tsx         # use AddButton as the trigger
components/units/, components/drivers/         # "Show archived" moves into filter sheet; preview link to summary line
app/(operations)/expenses/page.tsx, components/remittances/remittances-list.tsx  # pass export as `secondary`
tests/e2e/compact-phone-controls.spec.ts       # NEW
```

**Structure Decision**: Keep the single shared toolbar as the only place layout lives, so every list page
gets the pattern by changing props, not markup. `ListView` gains a `secondary` slot; `action` stays the Add button.

## Design decisions

1. **Breakpoint**: phone = below Tailwind `sm` (40rem). Use `max-sm:` / `sm:` classes, not a JS width check, so the server-rendered markup is right on first paint.
2. **Toolbar row**: `flex items-center gap-2`; search is `flex-1 min-w-0`; Filters, more and Add are fixed `size-11` (44 px) icon buttons. Four 44 px items plus gaps leave ≥ 150 px for search at 320 px.
3. **Add button**: `AddButton` renders the plus icon plus `<span className="max-sm:sr-only">label</span>`; name via visible-at-sm text and `sr-only` on phones, plus a tooltip title on hover/long-press.
4. **Filters sheet (phone)**: `Sheet side="bottom"` holding date options as small wrapping toggle chips (`aria-pressed`), custom From/To side by side, selects two per row at small size, and a footer with Reset (clears draft and applies) and Apply. Draft state works as today, so closing discards. From `sm` up, keep the current inline panel (smaller buttons).
5. **Chips**: one line, horizontally scrollable, at most the chips that fit; "Clear all" only when any is on. Date range is a chip too, so the date no longer needs its own button.
6. **Summary line**: count (and total), `hint`, `aside` link text and a compact Sort (small select, label hidden visually on phones, kept for screen readers) on one flex line that wraps only if it must.
7. **Show archived**: Units only. It keeps its page-level `archived=1` parameter and is passed to the toolbar as an `extraToggles` entry; the sheet shows it as a checkbox, it counts in the badge and shows as a chip. `aside` keeps only informational links (Drivers availability preview).
8. **Secondary actions**: `ListView.secondary` renders the current download button inline from `sm`, and inside a `DropdownMenu` (⋯) below `sm`. Menu only renders when `secondary` exists.
9. **Empty state**: `EmptyState` action uses the labelled compact `Button` only when the toolbar's Add is not present on the page; otherwise it shows text only.

## Risks

- Remittances and Expenses currently place the download icon in `action`; both pages must move it to `secondary`.
- `DownloadReportButton` owns its dialog state; needs an optional controlled mode for the menu item.
- Units and Drivers are local (in-browser) lists; the sheet must work in both server and local modes.
- Units page has a List/Daily assignment switch above the toolbar; it needs the same compact sizing (segmented toggle, smaller padding).
