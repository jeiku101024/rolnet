# Data Model: Compact Phone Controls

No stored data changes. Only view-model additions in `lib/pagination/list-controls.ts` and `ListView`:

- **ListControlsView** gains `extraToggles` (`param`, `label`, `checked`, `href`, `count?`), filled by the page (Units: `archived=1`); each counts toward the Filters badge and shows as a chip.
- **ListView** gains `secondary?: ReactNode` (actions shown in the ⋯ menu on phones).
- **Active chip**: derived from current filter values (`{ key, text, clear }`), already computed in `ListControls`; date range becomes a chip.
