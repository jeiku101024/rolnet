# Contract: add participants

## SQL function

`public.sf_add_participants(p_entries jsonb) returns uuid[]`

- `p_entries`: array of `{ "driver_id": "<uuid>" }` or `{ "name": "<text>" }`. A `driver_id` entry takes its name from the driver record.
- `security definer`, `set search_path = public`. Calls `sf_require_approved()` and `sf_lock()` first (same callers as single add: any approved user).
- `revoke all ... from public, anon, authenticated`, then `grant execute ... to authenticated` in the same migration.
- Returns the new participant ids in entry order.
- Errors (`P0001` unless noted), each naming the person:
  - "Add at least one person." / "Add at most 50 people at a time."
  - "Enter a name of 1 to 120 characters."
  - "A participant named X already exists."
  - "X appears more than once in the list."
  - "Pick X from the driver list instead." (X matches any driver who is not yet a participant, including one already in the list)
  - "Two drivers are named X. Rename one in Drivers first."
  - "This driver was not found." (`P0002`) / "X is already a participant." (names the driver)

## Server Action

`addParticipants(input: { entries: ({ driverId: string } | { name: string })[] })` returns `{ ok: true, data: { ids: string[] } }` or `{ ok: false, message }` through `run()`. Any approved user; refused in demo mode like other writes. Revalidates the sinking-fund layout. Toast: "N participants added" (or "Participant added" for one).

## UI contract

- Dialog "Add participant": driver picker + "Add all drivers"; chips with ×; "Other names (not drivers)" rows with "Add another name"; no Notes, no "Clear driver".
- Save label "Save N participants" (or "Save participant" for one); disabled while the list is empty or saving.
