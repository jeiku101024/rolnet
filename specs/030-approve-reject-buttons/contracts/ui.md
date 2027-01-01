# UI Contract: Staff row actions

## Component

`StaffRowActions({ userId, status, approve, reject, deactivate })` in `components/settings/staff-row-actions.tsx`
(client). `approve`, `reject`, `deactivate` are server actions `(userId: string) => Promise<{ ok: boolean; message?: string }>`
passed from the page.

## Buttons

| Button | Shown when | Variant | Icon | Label / busy label | Accessible name |
|--------|-----------|---------|------|--------------------|-----------------|
| Approve | status `pending` | `success` (filled) | check | Approve / Approving… | "Approve" |
| Reject | status `pending` | `destructive` (soft) | x | Reject / Rejecting… | "Reject" |
| Deactivate | status `approved` | `outline` | user-minus | Deactivate / Deactivating… | "Deactivate" |

Icons are `aria-hidden`; the label always shows. Size `default` (44 px high). The group wraps on a 360 px screen with a gap of `gap-2`.

## States

| State | Look and behavior |
|-------|-------------------|
| Rest | Variant fill, `cursor-pointer` |
| Hover | Fill changes (deeper for `success`, stronger tint for `destructive`, `bg-muted` for `outline`) |
| Pressed | 1 px press nudge (none under reduced motion) |
| Focus-visible | Focus ring from the base button |
| Busy (row) | Pressed button shows spinner + busy label and `aria-busy="true"`; every row button has `aria-disabled="true"`, `cursor-not-allowed`, dimmed; presses are ignored |
| Failure | Busy clears; a `role="alert"` line under the buttons shows the message; row unchanged |
| Success | Busy clears; the page re-renders the row; `markSaved(userId)` glows the row |

## Page contract

- Each staff `<tr>` carries `data-record-id={user_id}`.
- The three page actions return `{ ok, message? }`; they no longer redirect. The `?error=1` banner is removed.
- Reduced motion: no scale or travel, static spinner, row glow as a fade.
