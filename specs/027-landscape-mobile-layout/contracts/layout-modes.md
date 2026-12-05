# UI Contract: Layout Modes

The "interface" this feature exposes is the set of layout rules every screen inherits and the
hooks tests rely on. Changing any value here changes the spec's acceptance numbers.

## Modes

| Mode | Condition | Navigation | Header |
|------|-----------|-----------|--------|
| Phone portrait | width under 768 px, height over 500 px | Sheet opened from the header button | 4 rem sticky (unchanged) |
| Tablet / desktop | width 768 px and up, height over 500 px | 16 rem sidebar (unchanged) | `--shell-header-height` sticky (unchanged) |
| **Compact height** | height 500 px or less, any width | 4 rem icon rail, always visible; expand button opens the Sheet | 2.5 rem, hides on scroll down, returns on scroll up |

## Tokens and variants (`app/globals.css`)

| Name | Value | Purpose |
|------|-------|---------|
| `@custom-variant short` | `@media (max-height: 31.25rem)` | `short:` prefix for utilities |
| `--rail-width` | `4rem` | Icon rail width |
| `--shell-header-height-short` | `2.5rem` | Compact header height |
| `--space-page-x`, `--space-section-y` (short) | one step smaller than today | Tighter page spacing |

## Utility classes

| Class | Behaviour |
|-------|-----------|
| `.board-grid` | 1 column; `md` 2; `desk` 4. At `short`: 2 columns from 740 px, 3 from 900 px. |
| `.field-grid` | 1 column; 2 at `sm` and at `short`. Children with `.field-wide` span all columns. |

## Component behaviour

| Component | Compact-height behaviour |
|-----------|--------------------------|
| `Sidebar` | Renders `NavigationRail` plus the Sheet for the expanded menu. Desktop aside is hidden by CSS before hydration. |
| `NavigationRail` | Icon links with `aria-label` and tooltip; active item highlighted; expand button (`aria-label="Open navigation"`); scrolls vertically if items exceed height; respects safe-area insets. |
| `AppShell` header | `data-compact-header="true"` and `data-hidden="true"/"false"` attributes reflect the hide state. |
| `DialogContent`, `SheetContent` | Max height `100dvh` minus margin; title row sticky; body scrolls; `max-w-2xl` for dialogs. |
| `PopoverContent`, dropdown menu | Collision padding and available-height limit. |

## Test hooks

- Header: `header[data-slot="app-header"]` with `data-hidden`.
- Rail: `nav[aria-label="Primary navigation"][data-slot="navigation-rail"]`.
- Existing roles and names are preserved so current Playwright specs keep working: the expand
  button keeps the accessible name "Open navigation".

## Verified viewports

Landscape: 740 x 360, 844 x 390, 915 x 412, 956 x 440. Regression: 360 x 800 portrait (existing
project) and 1280 x 800 desktop.
