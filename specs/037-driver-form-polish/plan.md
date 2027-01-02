# Implementation Plan: Driver Form Polish (Role Selector and Dropdown Arrows)

**Branch**: `037-driver-form-polish` | **Date**: 2027-01-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/037-driver-form-polish/spec.md`

## Summary

Two visual fixes, no data or behaviour change. (1) Give the shared segmented selector a "fill" layout
(full column width, equal options, divider, same height/outline as text fields) and use it for the Role
control in Add driver and the other in-form selectors. (2) Make the shared form `Select` draw its own
arrow inside the field with the same right-hand spacing as the list-toolbar `FilterSelect`, so every form
and dialog dropdown is fixed at once.

## Technical Context

**Language/Version**: TypeScript, Next.js (App Router, Cloudflare Workers build), React, Tailwind tokens in `app/globals.css`

**Primary Dependencies**: existing only: `@base-ui/react` toggle-group, `lucide-react` (`ChevronDown` already used), shadcn `base-nova` components. No new libraries.

**Storage**: N/A (no schema, RLS, or migration changes)

**Testing**: Vitest (unit), Playwright e2e at the 360 px device in demo mode; pgTAP not needed

**Target Platform**: Mobile-first web, 360 px phone, landscape phone, desktop

**Project Type**: Web application (single Next.js monolith)

**Performance Goals**: No change; the sliding indicator keeps translate/scale only

**Constraints**: Tokens only (no hex, no arbitrary sizes); control radius 6px, min 44 px touch height; reduced-motion behaviour of the indicator preserved; DESIGN.md wins

**Scale/Scope**: 2 shared UI components + 1 CSS rule; about 16 files consume `Select` and 8 consume `SegmentedToggle` without edits to most

## Constitution Check

| Principle | Result |
|-----------|--------|
| I. Free tier | Pass: no new service or dependency |
| II. Monolith simplicity | Pass: edits to two shared components, no new abstraction |
| III. Data integrity | Pass: no data or money touched |
| IV. Mobile-first | Pass, and is the point: verified at 360 px, landscape and desktop |
| V. Compliance documents | Pass: not affected |

Post-design re-check: still passes; no Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/037-driver-form-polish/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-contract.md
└── tasks.md   # created by /speckit-tasks
```

### Source Code (repository root)

```text
components/ui/form-field.tsx          # Select: wrapper + inside chevron + pr-9 + truncate
components/ui/segmented-toggle.tsx    # new `fill` prop
components/ui/toggle-group.tsx        # fill layout (grid equal columns, divider, field height/radius)
app/globals.css                       # divider between options (token colour), if not done with utilities
components/drivers/add-driver-dialog.tsx   # Role uses fill
components/drivers/absence-dialog.tsx      # Absence type uses fill (in-form selector)
tests/e2e/                            # new form-controls spec; update drivers specs only if selectors change
```

**Structure Decision**: Fix at the shared components so all screens inherit the change. View switchers in page toolbars (List/Daily, Rank by, Period) keep the existing compact look; only in-form selectors opt in with `fill`.

## Design

1. **Select arrow**: `Select` in `form-field.tsx` renders `<span class="relative block min-w-0 w-full">` around the native `<select>` with `appearance-none truncate pr-9` and a `ChevronDown` (16 px, `right-3`, `text-muted`, `pointer-events-none`), the same as `FilterSelect`. Caller `className` stays on the `<select>`; `disabled`, `aria-invalid` and `name`/`defaultValue` pass through unchanged. `FilterSelect` stays as is (reference); they share the same class recipe.
2. **Segmented fill**: `SegmentedToggle` gets `fill?: boolean`. With `fill`, the group is `flex w-full` with each item `flex-1`, a `min-h-11` height and the control radius, a 1 px `control-border` divider between items, and the selected item uses the existing brand-soft indicator with `data-pressed` text. The group outline uses the same border/background tokens as `Input`.
3. **Indicator measurement**: the indicator is measured from the pressed item. The screenshot shows it covering both options, so the implementation must confirm the cause (likely the measurement taken while the dialog is animating or before items stretch) and re-measure after layout settles; the hook already re-measures on group resize.
4. **Unchanged**: values, validation, required markers, saved data, keyboard and ARIA (`aria-label`, one pressed item).

## Complexity Tracking

None.
