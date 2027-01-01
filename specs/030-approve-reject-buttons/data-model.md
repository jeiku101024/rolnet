# Data Model: Approve and Reject Button Redesign

No schema, RLS, function or type changes. The feature is presentation only.

## Staff account (existing, `profiles` rows with `role = 'staff'`)

| Field | Used for |
|-------|----------|
| `user_id` | Row key, `data-record-id`, argument to the three actions |
| `display_name` | Row label |
| `account_status` | `pending`, `approved`, `rejected`, `deactivated`; decides the actions offered and the badge |
| `created_at` | Registered date |

## Row states (client)

| Row status | Actions offered | After success |
|------------|-----------------|---------------|
| `pending` | Approve, Reject | Approve → `approved` (Deactivate offered). Reject → `rejected` (no actions), row stays until the next load applies the filter |
| `approved` | Deactivate | → `deactivated` (no actions) |
| `rejected`, `deactivated` | none | n/a |

Transient UI state per row: `busy` = none, `approve`, `reject` or `deactivate`; `notice` = none or a failure message. While `busy` is set every button in the row ignores presses.

## Server rules kept as is

Owner-only (`manage_users`), the last approved owner cannot be deactivated, demo mode refuses changes.
