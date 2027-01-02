# Research: Driver Form Polish

## R1: Where to fix dropdown arrows
- **Decision**: Fix the shared `Select` in `components/ui/form-field.tsx`. No screen uses a raw `<select>`; about 16 files import this `Select`, and list toolbars use `FilterSelect`, which already draws the arrow inside the field with `pr-9` and `right-3`.
- **Rationale**: One change fixes every form and dialog and keeps them identical to the toolbars.
- **Alternatives**: Editing each call site (16 files, drift risk); a global CSS rule on `select` (would also hit `FilterSelect` and is harder to test).

## R2: Arrow drawing method
- **Decision**: `appearance-none` plus a `lucide-react` `ChevronDown` in a relative wrapper, copying `FilterSelect`.
- **Rationale**: The native arrow cannot be moved reliably across browsers; the recipe already ships and is approved.
- **Alternatives**: `background-image` arrow (needs an arbitrary colour/size, breaks dark theme); replace with a custom listbox (a new component, loses the native mobile picker).

## R3: Role selector layout
- **Decision**: Add a `fill` option to `SegmentedToggle` / `ToggleGroup` rather than changing every use.
- **Rationale**: Toolbar switchers should stay compact; only form selectors need to match text fields. Existing props (`itemClassName`) show the component is already tuned per use.
- **Alternatives**: Restyle globally (risks the phone toolbar work in feature 036); replace with radio buttons or a select (changes behaviour, rejected by spec FR-002).

## R4: Indicator covering both options
- **Decision**: Reproduce in Playwright at 360 px and desktop during implementation, fix the measurement or layout root cause, and keep translate/scale only.
- **Rationale**: The screenshot shows the yellow box spanning both options, so layout alone may not be the whole cause.
- **Alternatives**: Drop the sliding indicator in forms (loses the approved motion behaviour).

## R5: Divider and colours
- **Decision**: Use the existing `control-border` token for the divider and outline; no new tokens.
- **Rationale**: DESIGN.md lists segmented control borders under that token (3:1 non-text contrast).
