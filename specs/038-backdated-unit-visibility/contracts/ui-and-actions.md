# Contract: Screens and Actions

## Server actions (`app/actions/units.ts`)

| Action | Input | Result | Errors |
|--------|-------|--------|--------|
| `createUnit` | existing fields + `inServiceFrom: YYYY-MM-DD` (optional; default today in fleet zone) | `{ id }` | "A unit can't start in the future." |
| `updateUnit` | existing fields + `inServiceFrom` | `{ id }` | future date; "This unit already has a record on {date}. Pick that date or earlier."; stale record |
| `setAllUnitsInServiceFrom` (new) | `{ date: YYYY-MM-DD, apply: boolean }` | `{ changed, unchanged, skipped: [{ unitId, name, earliestRecord }] }` | not owner; future date |

`setAllUnitsInServiceFrom` is owner-only (`requirePermission("manage_master_data")` plus the database `require_owner()`), refused in demo mode like the other unit writes, and revalidates `/units`, `/remittances`.

## Screens

| Screen | Change |
|--------|--------|
| Add unit dialog | New "In service from" date field under Status; pre-filled with today; max = today. Help text: "The first day this unit operates. Set an earlier date to record past days." |
| Unit page, Details | New read-only row "In service from"; editable in "Edit details" (max = today). Save errors appear in the existing error area. |
| Units register (list and cards) | Shows "In service from" (secondary text on the card, a column where the list has room). Owner sees a "Set all start dates" button in the page actions. |
| Set all start dates dialog | Date field (max = today). Step 1 "Preview" calls the action with `apply: false` and shows "N units will change, M already match, K skipped" with each skipped unit's earliest record date. Step 2 "Apply" calls with `apply: true`, closes, toasts "N units updated". Fits 360 px; stacks buttons. |
| Remittances Daily view / Daily assignment view | Empty state: "No units in service on this date. Earliest unit starts on {date}." when units exist but all start later; otherwise unchanged text. |

Accessibility: date inputs have visible labels and `max`; dialog follows the existing `Dialog` focus handling.
