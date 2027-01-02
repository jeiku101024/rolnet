# Tasks: Add Multiple Participants to the Sinking Fund

**Input**: Design documents in `specs/033-sf-add-multiple-participants/` (plan.md, spec.md, research.md, data-model.md, contracts/add-participants.md, quickstart.md)

**Tests**: Included. CLAUDE.md requires pgTAP for every SQL function and lint, typecheck and tests passing before a task is done.

**Format**: `- [ ] T### [P?] [US?] Description with file path`. `[P]` = different file, no dependency on an unfinished task.

## Phase 1: Setup

- [X] T001 Create branch `033-sf-add-multiple-participants` from `main` (the working tree holds uncommitted 031/032 work: the owner decides whether to commit it on its own branch first or carry it; do not stash or discard it without asking)
- [ ] T002 Read the Next.js guide in `node_modules/next/dist/docs/` for Server Actions and client forms before writing code (AGENTS.md rule)

## Phase 2: Foundational (blocks all user stories)

- [X] T003 Write migration `supabase/migrations/20270102000100_sf_add_participants.sql` creating `public.sf_add_participants(p_entries jsonb) returns uuid[]` per `contracts/add-participants.md`: `security definer`, `set search_path = public`, call `sf_require_approved()` then `sf_lock()`; 1 to 50 entries; entries are `{driver_id}` (name taken from `drivers.full_name`, driver must exist, not deleted, not already a participant) or `{name}` (trimmed, 1 to 120 characters); reject repeats within the list (case-insensitive), names equal to an active participant's `name_key` (reuse message "A participant named X already exists."), and typed names equal to the name of any driver who is not yet a participant, including one already in the list ("Pick X from the driver list instead."); two different drivers sharing a name ("Two drivers are named X. Rename one in Drivers first."); the driver-already-a-participant message must name the driver ("X is already a participant."); insert with `notes = null`; all in one transaction; then `revoke all ... from public, anon, authenticated` and `grant execute ... to authenticated` in the same file. Never edit a pushed migration.
- [X] T004 (written; passed 24/24 on rolnet-dev) [P] Write pgTAP `supabase/tests/constraints/480_sf_add_participants.sql`: mixed batch creates linked and unlinked rows with correct `driver_id`; driver name comes from the driver record even if a name is also sent; zero entries and 51 entries fail; duplicate within list fails and inserts nothing; existing active participant name fails and inserts nothing; driver already a participant fails with a message naming the driver; two drivers with the same name fail; new rows have `created_at`, `updated_at` and the actor column set like single add; typed name equal to an available driver's name fails; `anon` has no EXECUTE; unapproved user refused. Do not run it until the user approves (rolnet-dev rollback wrapper, no local Supabase).
- [X] T005 [P] Add `sf_add_participants` (args `{ p_entries: Json }`, returns `string[]`) to `types/database.ts` by hand (the file is hand-maintained, do not regenerate)
- [X] T006 [P] Add `participantsSchema` to `lib/validation/sinking-fund.ts`: `entries` array of 1 to 50 items, each `{ driverId: uuid }` or `{ name: trimmed string, min 1 "Enter a name.", max 120 "Use 120 characters or fewer." }`; message for over 50 is "Add at most 50 people at a time."
- [X] T007 Add `addParticipants` Server Action to `app/actions/sinking-fund.ts`: `requireUser()`, parse with `participantsSchema`, call `sf_add_participants` with `{driver_id}` / `{name}` entries, `revalidate()`, return `{ ids }`; leave `addParticipant` untouched (depends on T005, T006)
- [X] T008 [P] Add messages to `lib/sinking-fund/messages.ts`: toast "N participants added" (one person keeps "Participant added"), batch-limit text, "Pick X from the driver list instead.", "X appears more than once in the list."
- [X] T009 [P] Create pure list logic `lib/sinking-fund/participant-batch.ts`: `addDriver`, `addAllDrivers` (skips drivers already listed, stops at 50 and returns how many were left out), `removeEntry`, `addNameRow`, `validateBatch` (drops empty name rows, flags repeats case-insensitively after trimming, flags typed names equal to an available driver's name, enforces 50), and `saveLabel` ("Save participant" for one, "Save N participants" otherwise)
- [X] T010 [P] Unit tests `tests/unit/participant-batch.test.ts` for every function in T009, including the cap, trimming, case-insensitive repeats, and a typed name equal to a driver already chipped (flagged)

**Checkpoint**: function, action and list logic exist and are tested; the dialog still uses the old single add.

## Phase 3: User Story 1 - Import several drivers at once (P1)

**Goal**: pick many drivers, see them as chips, save once.

**Independent Test**: select three non-participant drivers, save once, three linked participants at ₱0.00.

- [X] T011 [P] [US1] Create `components/sinking-fund/dialogs/participant-entry-list.tsx` with a driver chip (name plus × button with an accessible "Remove NAME" label, wraps on narrow screens, tokens only, styled like the participant card's "Driver" tag)
- [X] T012 [US1] Rebuild `components/sinking-fund/dialogs/add-participant-dialog.tsx`: remove Notes, the Name-from-driver auto-fill and "Clear driver"; the "Import from drivers" picker adds a chip per pick (drivers already chipped are not offered); add an "Add all drivers" button (hidden when none remain; at the limit shows how many were left out); Save label from `saveLabel`, enabled with at least one entry; call `addParticipants`; one toast from T008 (depends on T007, T009, T011)
- [X] T013 [US1] Unit test `tests/unit/add-participant-dialog.test.tsx` (US1 part): picking two drivers shows two chips and leaves no name box filled; × removes the entry completely; "Add all drivers" adds each available driver once; one driver alone enables Save; double tapping Save sends one request; closing and reopening starts with an empty list

**Checkpoint**: MVP. Drivers can be enrolled in bulk.

## Phase 4: User Story 2 - Add several typed names (P1)

**Goal**: add people who are not drivers.

**Independent Test**: type three names in separate rows, save once, three unlinked participants.

- [X] T014 [US2] Add the "Other names (not drivers)" section with name rows, "Add another name" and a remove control per row to `components/sinking-fund/dialogs/participant-entry-list.tsx`, and wire it into `add-participant-dialog.tsx`; empty rows are ignored on save and an all-empty list shows "Enter at least one name."
- [X] T015 [US2] Extend `tests/unit/add-participant-dialog.test.tsx`: three typed names save as three unlinked entries; an empty row among filled rows is ignored; an all-empty list blocks saving with the message

## Phase 5: User Story 3 - Mix and recover from problems (P2)

**Goal**: mixed lists save safely; problems name the bad entry and save nothing.

**Independent Test**: two identical names in the list show an error on the repeat, nothing is created, and the fixed list saves.

- [X] T016 [US3] In `add-participant-dialog.tsx`, run `validateBatch` on Save and show row-level errors (repeat in list, typed name matching an available driver with "Pick X from the driver list instead.", over the limit); keep the built list after any failure
- [X] T017 (done in the dialog through `entryForMessage`; `form-kit.tsx` needed no change) [US3] Map server messages to rows in `components/sinking-fund/form-kit.tsx` `fieldForMessage` and in the dialog (match the person's name in the message; "A participant named X already exists." marks that row); an unmatched failure shows in the validation summary; the list stays in place
- [X] T018 [US3] Extend `tests/unit/add-participant-dialog.test.tsx`: repeat names flagged and nothing sent; typed driver name flagged; server "already exists" error marks the right row and keeps the list; mixed two drivers plus two names sends four entries, two with driver ids
- [X] T019 (2027-01-02: 4/4 pass against a demo build on :3100 at 360 px; that build needs `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` because demo mode is ignored in a production build with a real Supabase URL; the 50-entry case is covered by the unit test) [US3] Playwright `tests/e2e/sinking-fund-add-participants.spec.ts` on a seeded dev database (demo mode refuses writes; seed at least 3 drivers, and cover the 50-entry case in the unit test with a 360 px check if seeding 50 is impractical) following the quickstart: bulk drivers, typed names, error recovery, and a 360 px viewport with 50 entries where Save stays reachable and nothing scrolls sideways

## Phase 6: Polish

- [X] T020 [P] Delete the now-unused Notes state and any dead imports left in `add-participant-dialog.tsx`; grep for `addParticipant(` callers; keep it if any remain, otherwise leave it in place and note it as unused (no removal in this feature)
- [X] T021 [P] Update `docs/DEVELOPMENT.md` sinking-fund section and `DESIGN.md` if the chip pattern is new there
- [ ] T022 (done so far: eslint on touched files clean, typecheck clean, `pnpm test` 816 passed; e2e and `pnpm check` not run) Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`, and `corepack pnpm check`
- [X] T023 (done 2027-01-02: dry-run 24/24, applied to rolnet-dev via `db query` plus `migration repair --status applied` because the feature 020 migration is on the remote but not in this tree; post-apply 480 24/24 and 420 92/92) With the user's approval, push the migration to `rolnet-dev` and run pgTAP `480_sf_add_participants.sql` plus the full existing suite through the rollback wrapper
- [ ] T024 Walk through `quickstart.md` at a 360 px viewport (real phone if available) and record the result

## Dependencies and order

- Phase 1 then Phase 2 (blocks everything). Within Phase 2: T003 before T004 and T005; T005 and T006 before T007; T009 before T010 and T012.
- US1 (T011-T013) is the MVP. US2 and US3 edit the same dialog and list files, so run them in order: US1, US2, US3.
- Polish after all stories; T023 needs user approval.

## Parallel examples

- After T003: T004, T005, T006, T008, T009 touch different files and can run together.
- T010 runs alongside T007 once T009 exists.
- T020 and T021 run together at the end.

## Implementation strategy

1. Finish Phase 2, then US1 as the MVP: the owner can already enroll all drivers at once.
2. Add US2 (typed names), then US3 (safe errors), testing after each.
3. Finish with the full checks, the approved database run, and the phone walkthrough.
