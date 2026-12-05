# Implementation Plan: Sliding Tab Highlight

**Branch**: `028-sliding-tab-highlight` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/028-sliding-tab-highlight/spec.md`

## Summary

Move the yellow "selected" background out of each toggle button and into one indicator element owned
by the shared `ToggleGroup` (`components/ui/toggle-group.tsx`). The group measures the pressed button
(left offset and width) and positions the indicator with CSS `translate` and `scale` only, so it glides
between options and ends exactly under the pressed label (FR-001, FR-002, FR-006). Because every
segmented control in the app (`SegmentedToggle`, the Sinking fund view toggle, the Add transaction
type picker) renders through `ToggleGroup`, one change covers all of them (FR-003, SC-005). First
display and late-appearing controls place the indicator with no transition (FR-004). Reduced motion
swaps the slide for a roughly 100 ms cross-fade (FR-007, clarification 2026-12-06). No data, schema,
dependency or permission changes.

Research decisions are in [research.md](research.md). UI contract: [contracts/ui.md](contracts/ui.md).

## Technical Context

**Language/Version**: TypeScript 5, React 19.3, Next.js 16.4 (App Router; vinext/Cloudflare Workers build)

**Primary Dependencies**: `@base-ui/react` (Toggle, ToggleGroup), Tailwind CSS 4 (CSS-first config in
`app/globals.css`). No new dependencies, no animation library (CLAUDE.md).

**Storage**: N/A (presentation only; no database or migration changes)

**Testing**: Vitest + Testing Library (indicator placement logic, reduced-motion class, selection
behavior unchanged), Playwright (slide happens, alignment within 1 px at 360 px and landscape)

**Target Platform**: Phone and desktop browsers, light and dark themes

**Project Type**: Web application (single Next.js monolith)

**Performance Goals**: Slide 280 ms or less (SC-001, reuses `--motion-swap` family timing); the press
handler runs before and independent of the animation (SC-003)

**Constraints**: Only `opacity`, `scale`, `translate` animate; never `width`, `height`, `left`, `top`
(DESIGN.md Motion). Timings and easing from `--motion-*` tokens. No hex colors or arbitrary sizes in
components. Works at 360 px and in landscape (027 `short` variant stays untouched).

**Scale/Scope**: 1 shared component (`toggle-group.tsx`), 1 hook, about 12 lines of CSS in
`app/globals.css`, 1 DESIGN.md paragraph, 1 unit test file, 1 e2e spec. 6 consumers inherit it
without edits.

## Constitution Check

*GATE: passed before Phase 0 and again after Phase 1 design.*

| Principle | Result |
|-----------|--------|
| I. Free-Tier Sustainability | Pass. No new service or dependency. |
| II. Monolithic Simplicity | Pass. One shared component plus one small hook; the indicator is a plain element, no library. |
| III. Data Integrity and Auditability | Not affected. No money, records or deletes touched. |
| IV. Mobile-First, Human-Centered Operations | Pass. 360 px and landscape are acceptance cases; touch targets and labels unchanged. |
| V. Compliance Document Lifecycle | Not affected. |
| Quality gates | No schema change, so no migration or pgTAP. Lint, typecheck, unit tests required. |

No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/028-sliding-tab-highlight/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
components/ui/toggle-group.tsx      # ToggleGroup renders the indicator; items lose their own pressed background
hooks/use-sliding-indicator.ts      # NEW: measures the pressed item, returns x / width / ready, re-measures on resize
app/globals.css                     # .seg-indicator, .seg-ghost rules + reduced-motion block
DESIGN.md                           # Motion section: one line on the sliding indicator
tests/unit/toggle-group.test.tsx    # NEW
tests/unit/use-sliding-indicator.test.ts  # NEW
tests/e2e/tab-highlight.spec.ts     # NEW
```

**Structure Decision**: Single project. The behavior lives in the shared `ToggleGroup`, not in
`SegmentedToggle`, because the Sinking fund view toggle and the Add transaction picker use
`ToggleGroup` directly; fixing it there reaches every control with no per-screen edits (FR-003).

## Design

1. **Indicator element**: `ToggleGroup` becomes `relative` and renders
   `<span aria-hidden class="seg-indicator" data-ready=... style={{ "--seg-x": "<px>", "--seg-w": "<px>" }}>`
   before its children. Items get `relative z-10` so the label stays above it (FR-010) and drop
   `data-pressed:bg-brand-soft` (keeping `data-pressed:text-brand-dark` and hover).
2. **Geometry without animating width**: the indicator has a fixed base width equal to the first
   measured selected width (`--seg-base`). It is placed with `translate: var(--seg-x) 0` and sized to
   the target with `scale: calc(var(--seg-w) / var(--seg-base)) 1`, `transform-origin: left`. Only
   `translate` and `scale` transition, honoring the DESIGN.md rule. Unequal option widths
   ("Top participants" vs "Participants") stretch by a small ratio, and a 0.875 to 1.7 ratio keeps
   the rounded corners visually fine. Final rest position is exact to the pixel (SC-002).
3. **Measurement** (`useSlidingIndicator(ref, value)`): in `useLayoutEffect`, find
   `[data-pressed]` inside the group and read `offsetLeft` and `offsetWidth` (relative to the padded
   group, immune to scroll and zoom transforms). A `ResizeObserver` on the group re-measures after
   rotation, font load, label change or wrap (FR-008). Re-runs when `value` changes.
4. **No first-display slide**: the indicator renders with `data-ready="false"` (transitions off) until
   the first measurement with width greater than 0, then flips to `true` after one animation frame.
   A control inside a dialog that opens later measures as 0 while hidden; the observer fires when it
   appears and the same rule applies (FR-004).
5. **Retarget and rapid presses**: transitions on CSS properties retarget from the current computed
   value on their own, so a mid-slide press continues smoothly (FR-005). Pressing the selected item
   keeps today's no-op (`SegmentedToggle` already ignores it).
6. **Reduced motion**: under `prefers-reduced-motion: reduce` the `translate` and `scale` transitions
   are `none` (the indicator jumps to the target), and a short-lived ghost copy at the old position
   plays `seg-fade-out` (about 100 ms) while the live indicator plays `seg-fade-in`, giving the
   cross-fade the owner chose. The ghost is removed on `animationend`.
7. **Focus ring**: the ring stays on the item (`focus-visible`), which sits above the indicator by
   `z-10`; nothing clips it (FR-011).
8. **Timing token**: add `--motion-slide: 260ms` to `app/globals.css` next to the other `--motion-*`
   tokens, easing `--motion-ease-out`. 260 ms is inside the 350 ms limit and is a one-token addition,
   consistent with the shared motion language.

## Risks

- jsdom has no layout, so unit tests assert style variables from mocked `offsetLeft` and
  `offsetWidth`; real alignment is proven by Playwright (1 px rule at 360 px and landscape).
- Disabled items and wrapped groups (`flex-wrap` in the Add transaction picker): the indicator
  follows the pressed item on whichever row it sits; with wrap, `translate` also needs a Y offset, so
  the hook returns `y` and `h` too and the CSS uses `translate: var(--seg-x) var(--seg-y)` and
  `scale: sx sy`.
- Two stacked rapid changes when the ghost is active: the ghost is replaced, never queued.

## Complexity Tracking

None.
