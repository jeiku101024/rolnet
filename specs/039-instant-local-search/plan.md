# Implementation Plan: Instant Search Filtering

**Branch**: `039-instant-local-search` | **Date**: 2027-01-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/039-instant-local-search/spec.md`

## Summary

Searching participants, units, and drivers must filter on every keystroke with no server round trip. The fix is UI-only. The participants view already filters its cards locally but mounts `ListSearch` without its `local` flag, so after each typing pause it calls `router.replace`, which re-renders the page on the server (the "reload"). The plan switches the participants search to the existing local mode (address kept current with `history.replaceState`), makes its sort and empty message follow the text on screen, and verifies that Units and Drivers (already on `LocalTable`) show no loading state and keep search text across sort, filter and archived changes. No schema, API, or dependency change.

## Technical Context

**Language/Version**: TypeScript, Next.js (vinext build for Cloudflare Workers), React client components

**Primary Dependencies**: existing only: `components/ui/list-search.tsx`, `components/ui/local-table.tsx`, `lib/pagination/list-page.ts`. No new libraries.

**Storage**: N/A (no data or migration changes)

**Testing**: Vitest + Testing Library (`tests/unit`), Playwright (`tests/e2e/sinking-fund.spec.ts`)

**Target Platform**: Mobile-first web app, 360 px minimum

**Project Type**: Web application (single Next.js monolith)

**Performance Goals**: Visible list updates within 100 ms of a keystroke for up to 200 records

**Constraints**: No reload, loading state, or focus loss while typing; search text stays in the address (reload, share, Back/Forward)

**Scale/Scope**: Three screens, tens to low hundreds of rows each

## Constitution Check

*GATE: passes before research and after design.*

- **I. Free tier**: no new service or dependency. Pass.
- **II. Monolith simplicity**: reuses the existing local-search path instead of adding a client search library or cache. Pass.
- **III. Data integrity**: no data, money, or schema change. N/A.
- **IV. Mobile-first**: acceptance includes a 360 px check for all three screens. Pass.
- **V. Compliance documents**: unaffected. N/A.
- **Repo rules** (CLAUDE.md): no new components or animation libraries, no hex colors or arbitrary sizes, no migration. Pass.

## Project Structure

### Documentation (this feature)

```text
specs/039-instant-local-search/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── search-behavior.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
components/
├── sinking-fund/participants-view.tsx   # use local search; sort + empty text follow typed text
├── ui/list-search.tsx                   # local mode: confirm no pending state, Enter/Clear behavior
├── ui/local-table.tsx                   # confirm units/drivers behavior (adjust only if a gap is found)
└── ui/paged-list.tsx                    # no change expected
app/(owner)/units/page.tsx               # verify only
app/(owner)/drivers/page.tsx             # verify only
tests/
├── unit/                                # new: participants search is local; text survives sort change
└── e2e/sinking-fund.spec.ts             # add: typing causes no navigation request
```

**Structure Decision**: Single Next.js project; changes stay in shared list components and the participants view.

## Complexity Tracking

No constitution violations.
