# Research: Compact Phone Controls

All unknowns resolved from the existing code; no external research needed.

## Decision: Bottom sheet from the existing Sheet component
- **Rationale**: `components/ui/sheet.tsx` already wraps the Base UI Dialog with focus trap, Escape, outside click and motion tokens; only `left` and `right` sides exist, so add `bottom`.
- **Alternatives**: a new Popover or drawer library (rejected: no new UI libraries); inline panel (rejected by clarification).

## Decision: CSS breakpoints, not JavaScript width detection
- **Rationale**: Server-rendered HTML is correct on first paint, no hydration flash; matches existing `sm:` usage in `ListControls`.
- **Alternatives**: `useMediaQuery` (rejected: flash and extra state).

## Decision: Icon-only Add via one shared `AddButton`
- **Rationale**: Three dialogs duplicate `<Plus/>` + label; one component keeps naming, 44 px target and tooltip consistent.
- **Alternatives**: edit each trigger separately (rejected: drift).

## Decision: Move "Show archived" into the filter definitions
- **Rationale**: Clarified answer A. It is already a URL toggle; expressing it as a filter def makes the badge and chips free.
- **Alternatives**: keep on the summary line (rejected by clarification).

## Decision: "more" menu through the existing DropdownMenu, with a controlled DownloadReportButton
- **Rationale**: Clarified answer B. `dropdown-menu.tsx` exists; the report overlay keeps one implementation and is opened from either the inline icon (≥ `sm`) or the menu item.
- **Alternatives**: duplicate the report dialog (rejected).

## Decision: Chips scroll horizontally on one line
- **Rationale**: Bounded height on phones; avoids the "+N more" logic the spec allowed as an alternative.
- **Alternatives**: wrap to two lines plus "+N" (more code, same outcome).
