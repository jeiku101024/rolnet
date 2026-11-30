# Data Model: Page Skeleton Loading

No data is stored, read or changed. There is no schema, migration, RLS or generated-type change.

## Presentational entities

| Entity | Purpose | Notes |
|---|---|---|
| Skeleton block | One pulsing placeholder (line, bar or box). | `aria-hidden`, pulse disabled under reduced motion. |
| Skeleton composition | A page-shaped arrangement of blocks (table list, paged list, daily board, detail, dashboard, documents, sinking fund, forbidden). | Static; takes at most a static heading (eyebrow, title). |
| Skeleton page wrapper | The `workspace` section carrying `aria-busy` and one hidden status text. | Replaces the old "Loading…" component. |

## Rules

- A skeleton never receives real data and has no interactive elements.
- Static eyebrow and title text must equal the real page's text.
