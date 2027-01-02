# Data Model: Instant Search Filtering

No persisted data changes. No migration, RLS, or type change.

## Client-side state

| Item | Where | Notes |
|------|-------|-------|
| Search text (`typed`) | Participants view / `LocalTable` state | Updated on every keystroke; drives the filter. |
| Address `q` parameter | Browser address | Written by `history.replaceState`; read on load to seed the text. |
| Row list | Loaded once from the server | Never changed by searching. |

## Matching rules (unchanged)

- Trim, lowercase, substring match.
- Participants: name. Units: name, body number, plate, motorcycle, status label. Drivers: the `text` field built on its page (name, phone, license number).
- Changing the text resets paging to page 1.
