# Contract: Unit display on expense screens

| Screen | Shows |
|---|---|
| Add / Edit expense, Unit choice | `{name} · Body {body} · {plate}`; an archived unit on an edited expense adds ` (archived)` and stays disabled |
| Expenses list, Unit column | name as the label (link to `/units/{id}` for the owner, plain text otherwise); `Body {body}` as a muted second line |
| List Unit filter options | `{name} · Body {body}` |
| Delete expense dialog, Unit line | `{name} · Body {body}` |
| List search box | matches expense notes, custom category, category label, date, amount, and now unit name and body number |

Rules: separators are " · ". Text wraps at 360 px; no fixed widths. Name is shown as plain text (never interpreted).
