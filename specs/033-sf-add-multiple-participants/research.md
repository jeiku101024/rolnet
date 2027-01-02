# Research: Add Multiple Participants

## R1. One transaction for the batch
- **Decision**: New SQL function `sf_add_participants(p_entries jsonb) returns uuid[]` that does all inserts and checks in one call.
- **Rationale**: The spec requires all-or-nothing. Calling `sf_add_participant` in a loop from the server would leave a partial group on failure. The constitution prefers one transactional function when a schema change is already allowed.
- **Alternatives**: loop of single calls with a compensating soft-delete (rejected: leaves junk rows, violates all-or-nothing); client-side retry (rejected: partial state).

## R2. Where the driver's name comes from
- **Decision**: For an entry with a driver id, the function ignores any client name and uses `drivers.full_name`. Typed entries send only a name.
- **Rationale**: The chip never has an editable name, and this removes the old bug where a typed name and a driver link could disagree.

## R3. Validation split
- **Decision**: The client checks the obvious cases immediately (empty rows, repeats within the list, driver picked twice, typed name equal to an available driver's name, 50 cap). The function repeats every check and is authoritative, so a driver who became a participant in another session is caught on save.
- **Rationale**: Instant feedback on a phone, with a server that never trusts the client.

## R4. Error mapping to rows
- **Decision**: Function messages name the person ("A participant named Ana already exists." is reused; the driver-already-a-participant message is reworded to "Ana is already a participant."; new: "Ana appears more than once in the list.", "Pick Ana from the driver list instead.", "Add at most 50 people at a time."). The dialog marks the row whose name appears in the message.
- **Rationale**: No error-code channel exists in `run()`; matching the name keeps the existing action pattern.

## R5. Retry after a dropped connection
- **Decision**: No idempotency key. A retry of a batch that actually saved fails with "A participant named X already exists" and the list is reloaded, which tells the owner it worked.
- **Rationale**: Single add has the same behavior; participant creation carries no money.

## R6. Old single-add function and action
- **Decision**: Keep `sf_add_participant` and `addParticipant` unchanged (existing pgTAP and specs use them). The dialog no longer calls them.
- **Rationale**: Never edit a pushed migration; removal can be a later cleanup.

## R7. Chips
- **Decision**: Build a small chip from existing tokens in `participant-entry-list.tsx`; no new component library.
- **Rationale**: DESIGN.md forbids new component libraries; the participant card already has a "Driver" tag style to match.

## R8. Notes
- **Decision**: The new function has no notes parameter; the column stays, unused by this flow.
