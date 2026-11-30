# UI Contract: Skeleton Loading

## Wrapper

- Root: `<section class="workspace" aria-busy="true">` (auth-narrow and other variants not needed; auth renders nothing).
- Exactly one visually hidden element with `role="status"` and the text "Loading". No other text announced.

## Placeholders

- Every placeholder: `aria-hidden="true"`, `animate-pulse motion-reduce:animate-none`, token colors only (`bg-brand-soft`, `bg-surface`), no hex values or arbitrary sizes.
- No `a`, `button`, `input`, `select`, `textarea`, or elements with `tabindex` inside a skeleton.

## Headings

- Eyebrow and title that are static on the real page render as real text in the same `PageHeader` markup; data-dependent titles and all descriptions render as pulse bars.

## Layout

- No horizontal overflow at a 360 px viewport.
- Container classes match the real page (`workspace`, `workspace-grid`, `workspace-grid-wide`, card grids) so content swaps in place.

## Per route

| Route | Skeleton |
|---|---|
| `/dashboard` | Dashboard bands (4) |
| `/units` | Table list with toolbar (default list view) |
| `/units/[id]` | Unit detail |
| `/drivers` | Table list with toolbar |
| `/drivers/[id]` | Driver profile (summary strip, tabs) |
| `/documents` | Two-pane documents |
| `/audit` | Paged list |
| `/settings/staff` | Table list |
| `/remittances` | Daily board |
| `/remittances/[id]` | Remittance detail (two-column) |
| `/expenses` | Table list |
| `/sinking-fund` | Summary strip plus transactions card |
| `/sinking-fund/participants/[id]` | Participant detail |
| `/forbidden` | Message card |
| `/login`, `/register` | none (layout card only) |
| `/` | Minimal skeleton |
