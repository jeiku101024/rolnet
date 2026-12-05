# UI Contract: Sliding Tab Highlight

## ToggleGroup (shared)

- Renders one `aria-hidden` indicator element before its items. It is not focusable and adds nothing to the accessibility tree.
- Public props are unchanged (`value`, `onValueChange`, `className`, `aria-label`). Consumers need no edits.
- Items sit above the indicator; the pressed item keeps `data-pressed` and `text-brand-dark`; the yellow background now comes from the indicator.

## Indicator

| Aspect | Rule |
|--------|------|
| Animated properties | `translate`, `scale` only (reduced motion: `opacity` only) |
| Duration / easing | `--motion-slide` (260 ms) / `--motion-ease-out` |
| First display | No transition until first non-zero measurement (`data-ready="true"`) |
| Reduced motion | No travel; 100 ms cross-fade between old and new position |
| Rest position | Within 1 px of the pressed item's edges |
| Color | Same brand-soft yellow as today, light and dark themes |

## Unchanged behavior

Exactly one option selected; pressing another calls the same handler; pressing the selected option does nothing; keyboard arrows, focus ring and screen-reader names are as before.
