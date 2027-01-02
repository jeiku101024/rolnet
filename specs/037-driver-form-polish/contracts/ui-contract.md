# UI Contract: Form Select and Fill Segmented Toggle

## `Select` (`components/ui/form-field.tsx`)
- Props: unchanged (`SelectHTMLAttributes<HTMLSelectElement>`); `className` applies to the `<select>`.
- Renders a full-width wrapper with the native `<select>`, `appearance-none truncate pr-9`, and a decorative chevron 16 px at `right-3`, vertically centred, `pointer-events-none`, `aria-hidden`.
- Disabled and `aria-invalid` states keep their current styling; the chevron never intercepts clicks.

## `SegmentedToggle` (`components/ui/segmented-toggle.tsx`)
- New optional prop `fill?: boolean` (default `false` = today's compact look).
- With `fill`: full column width, equal-width options, 1 px divider between options, min height 44 px, control radius, same outline as text fields; exactly one option pressed.
- Accessibility unchanged: group has `aria-label`, options are toggle buttons, keyboard selection works.
- `onChange` and the values passed in and out are unchanged.

## Call sites using `fill`
- Add driver: Role. Add absence: Absence type. Others stay compact unless the quickstart review shows a form-row mismatch.
