# Data Model: Landscape Layout on Mobile Devices

This feature adds **no stored data**: no tables, columns, migrations, RLS policies, storage
objects or API fields. `types/database.ts` is unchanged and there is no pgTAP work.

## Client-side UI state (in memory only)

These values live in the browser for the current page view. They are not persisted.

| State | Values | Source | Used by |
|-------|--------|--------|---------|
| Compact height | `true` when viewport height is 500 px or less | Media query `(max-height: 500px)` | Sidebar (rail vs full vs sheet), header |
| Expanded menu open | `true` / `false` | Existing sidebar `openMobile` state (reused for the expanded rail panel) | Sheet menu |
| Header hidden | `true` after scrolling down in compact height; `false` at top, on scroll up, or while focus is inside the header | Scroll direction | Header slide |

### State rules

- Rotating the device re-evaluates compact height at once; open dialogs, form values and the
  current route are not touched (FR-006).
- Header hidden is always `false` when compact height is `false`, and when the user prefers
  reduced motion it switches without animation.
- The expanded menu closes on navigation (existing behaviour) and when compact height turns off.
