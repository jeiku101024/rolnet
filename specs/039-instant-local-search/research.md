# Research: Instant Search Filtering

## R1 — Where the reload comes from
- **Decision**: The participants view renders `ListSearch` without `local`, so after the 250 ms typing pause it runs `router.replace(...)` inside a transition. That re-runs the server page (the reload, plus the "Searching…" label). Card filtering itself is already local (`useDeferredValue` + `filter`).
- **Rationale**: Read directly from `components/ui/list-search.tsx` (`send`) and `components/sinking-fund/participants-view.tsx`.
- **Alternatives**: Removing URL sync altogether — rejected, it would lose reload/share/Back restore (FR-006).

## R2 — Keeping the address current without a server trip
- **Decision**: Use `ListSearch`'s existing `local` mode: `window.history.replaceState` writes `q` to the address, with no navigation.
- **Rationale**: Already proven by Units and Drivers (`LocalTable`); zero new code paths.
- **Alternatives**: `router.replace` with a longer pause (still reloads); no address sync (breaks FR-006).

## R3 — Stale text after local search
- **Decision**: In local mode the server-provided `searchParams` and `params.q` no longer track what is typed. The participants view must (a) build its sort link from the typed text / current address and (b) pick its empty message from the typed text, not `params.q`.
- **Rationale**: Otherwise changing sort would restore the old query, and the "no match" message would lag (FR-007, FR-008).
- **Alternatives**: Re-fetching on sort — unnecessary, sorting is already local.

## R4 — Units and Drivers
- **Decision**: Both use `LocalTable` (client-side search and paging, `replaceState`, `key` reset on sort/filter/archived change). Verify: no pending label, text kept across filter changes, Enter and Clear work. Fix only gaps found.
- **Rationale**: The request was "same functionality"; code already matches, so work is verification plus tests.
- **Alternatives**: Rewriting as a shared hook — rejected as speculative (Principle II).

## R5 — Sort/filter changes reset the table
- **Decision**: Sort and filter on Units/Drivers still go to the server, and the `key` reset re-seeds `LocalTable` from the URL `q`. Confirm `q` is in that URL (LocalTable builds links from the on-screen text), so search survives.
- **Rationale**: Spec FR-007.
