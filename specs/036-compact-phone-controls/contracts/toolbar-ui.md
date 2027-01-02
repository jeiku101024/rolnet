# UI Contract: List toolbar (phone, below `sm`)

| Element | Rule |
|---------|------|
| Row | `[search (flex-1)] [Filters] [⋯ if secondary] [＋ Add if action]`, one line from 320 px up |
| Add | Icon only, 44×44, accessible name = full action ("Add driver"), tooltip on hover/focus |
| Filters | 44×44 icon, badge with count when > 0, `aria-expanded`, opens bottom sheet; absent when the page has no filters |
| ⋯ | 44×44, menu items = secondary actions; absent when none |
| Sheet | Title "Filters", close button, date options, filter selects, Reset + Apply footer; Escape/outside tap/Back close without applying; max height 85dvh, scrolls inside |
| Chips | One scrollable line under the row, each removable (`aria-label="Remove filter …"`); "Clear all" only when any on |
| Summary line | `count · total · hint · aside links` left, compact Sort right |
| From `sm` | Labelled Add, inline filters and download icon, smaller controls |
