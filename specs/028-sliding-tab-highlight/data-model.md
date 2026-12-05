# Data Model: Sliding Tab Highlight

No database, API, or stored data changes. Presentation only.

## Transient UI state (client, not persisted)

| Name | Type | Meaning |
|------|------|---------|
| `x`, `y` | px | Offset of the pressed option inside the group |
| `w`, `h` | px | Size of the pressed option |
| `base` | px | First measured selected width, the indicator's fixed base size |
| `ready` | boolean | False until the first non-zero measurement; transitions are off while false |
| `ghost` | `{x, y, w, h}` or null | Previous position, shown only during a reduced-motion cross-fade |
