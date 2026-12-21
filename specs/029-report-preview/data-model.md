# Data Model: Report Preview Before Download

No database tables, columns, or migrations. All entities are in-memory shapes derived from the feature 014 `SheetModel`.

## PreviewSheet (derived, read-only)

Produced by `sheetsToPreview(sheets: SheetModel[]): PreviewSheet[]` in `lib/reports/sheet-preview.ts`.

| Field | Type | Source / rule |
|---|---|---|
| `name` | string | `SheetModel.name` (same text and order as the file's tab) |
| `columns` | number | count of columns, from `SheetModel.columns.length` |
| `rows` | `PreviewRow[]` | one per `SheetModel.rows` entry, in order |
| `links` | map cell ref → sheet name | `SheetModel.hyperlinks` (summary sheet jump links) |

## PreviewRow

| Field | Type | Rule |
|---|---|---|
| `kind` | `"title" \| "subtitle" \| "note" \| "header" \| "data" \| "subtotal" \| "total" \| "empty-line"` | classified from the cells' style names (research R4) |
| `cells` | `PreviewCell[]` | one per column; merged bands become one cell spanning the row |

## PreviewCell

| Field | Type | Rule |
|---|---|---|
| `text` | string | display text from `Cell.v` and the style's number format (research R3); empty for null |
| `align` | `"left" \| "right"` | from the style's `h` |
| `tone` | `"normal" \| "overdue" \| "negative"` | overdue style, or a negative amount |
| `span` | number | columns covered by a merge starting here |
| `linkTo` | string \| undefined | target sheet name when the cell is an internal link |

## ReportPreview (what the UI holds)

| Field | Type | Rule |
|---|---|---|
| `fileName` | string | the same name a direct download would use |
| `preparedAt` | string (ISO) | set when the preview data was fetched |
| `sheets` | `PreviewSheet[]` | at least one; a report with no data still has its title band and an "empty-line" row |

## Invariants

- `sheets.map(s => s.name)` equals the built file's sheet names, same order (SC-001 test).
- Row count and each row's cell texts equal the file's displayed values for the same inputs.
- No field holds centavos; values are the pesos the model already carries.
- A `ReportPreview` is never persisted and is dropped when the overlay closes.
