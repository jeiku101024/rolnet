# Research: Sliding Tab Highlight

## R1. Where does the indicator live?

- **Decision**: Inside the shared `ToggleGroup` (`components/ui/toggle-group.tsx`).
- **Rationale**: Consumers are `SegmentedToggle` (Units, Remittances, report export, dialogs, Top
  view filters), the Sinking fund `ViewToggle`, and the Add transaction type picker, and the last two
  use `ToggleGroup` directly. One place covers all of them (FR-003).
- **Alternatives**: Only `SegmentedToggle` (leaves two controls jumping); a new wrapper component
  (forces edits at every call site for no gain).

## R2. How to animate position and width under the "only opacity, scale, translate" rule

- **Decision**: One indicator with a fixed base size, moved by `translate` and sized by `scale`,
  `transform-origin: left top`. Geometry comes from measuring the pressed item.
- **Rationale**: Complies with DESIGN.md Motion, GPU-friendly, retargets mid-flight on its own.
- **Alternatives**: Animate `left` and `width` (forbidden by DESIGN.md, causes layout work); View
  Transitions API (uneven support on older phones, adds page-level behavior); a motion library
  (forbidden, CLAUDE.md); per-item background fade (not a slide, fails the request).
- **Trade-off**: Scaling stretches the indicator's rounded corners slightly. Option widths differ by
  under 2x here, so it is not noticeable; if it ever is, the corner radius can move to a nested
  element.

## R3. Measuring

- **Decision**: `offsetLeft`, `offsetTop`, `offsetWidth`, `offsetHeight` of the `[data-pressed]`
  child, in `useLayoutEffect`, plus a `ResizeObserver` on the group.
- **Rationale**: Offsets are layout-relative and unaffected by transforms or scroll;
  `ResizeObserver` covers rotation, fonts loading, label changes and the 027 landscape layout.
- **Alternatives**: `getBoundingClientRect` (affected by transforms and scroll, needs subtraction);
  window `resize` listener (misses font loads and container changes).

## R4. First display and hidden controls

- **Decision**: Transitions are off until the first measurement with width greater than 0, then
  enabled on the next animation frame.
- **Rationale**: Prevents the highlight flying in from the corner on page load or when a dialog
  opens (FR-004).

## R5. Reduced motion

- **Decision**: No travel. The live indicator jumps to the target and plays a 100 ms fade-in while a
  ghost at the previous position plays a 100 ms fade-out and is then removed.
- **Rationale**: Matches the answer in spec Clarifications (cross-fade, about 100 ms, no travel) and
  the DESIGN.md rule that reduced motion keeps only short fades.
- **Alternatives**: Instant change (rejected by the owner); fade only the new indicator (no old
  fade-out, not a true cross-fade).

## R6. Duration

- **Decision**: New token `--motion-slide: 260ms` with `--motion-ease-out`.
- **Rationale**: Existing tokens are 180 (enter), 320 (swap), so neither fits a tab slide well: 180
  feels abrupt over three wide options, 320 sits close to the 350 ms cap. 260 ms leaves headroom for
  SC-001.
- **Alternatives**: Reuse `--motion-swap` (320 ms, near the cap).

## R7. Testing

- **Decision**: Unit tests mock offsets and assert CSS variables, the reduced-motion class and that
  selection callbacks are unchanged. Playwright checks that the indicator's `translate` changes over
  time after a press (proves motion) and that its final box is within 1 px of the pressed item at
  360 px portrait and a landscape phone viewport, plus a reduced-motion run that asserts no
  translate transition.
