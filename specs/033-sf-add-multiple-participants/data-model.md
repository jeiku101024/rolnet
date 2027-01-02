# Data Model: Add Multiple Participants

No table, column, index or policy changes. `sf_participants` (name, name_key, driver_id, notes, archived_at, deleted_at, timestamps) is unchanged; rows created by the batch have `notes = null`.

## Form-only entry (not stored until saved)

| Field | Meaning |
|-------|---------|
| kind | `driver` (chip) or `name` (typed row) |
| driverId | set when kind is `driver` |
| name | display name for a chip; typed text for a name row |

## Rules applied to the batch (client and function)

- 1 to 50 entries after empty name rows are dropped.
- A driver appears once; the driver must exist, not be deleted, and not already be a participant.
- Names compare trimmed and case-insensitively, within the list and against active participants.
- A typed name equal to an available driver's name is refused with a prompt to pick the driver.
- Any failure rolls back the whole batch.
