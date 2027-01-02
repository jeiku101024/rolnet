# Quickstart: Validate Instant Search Filtering

**Prerequisites**: `corepack pnpm install`; demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) or the live dev server on :3000.

## Automated

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
```

Expected: all pass, including the new checks that typing on the participants screen makes no navigation/RSC request and that sort changes keep the search text.

## Manual (phone width 360 px, then desktop)

1. Sinking Fund → Participants: type a name letter by letter. Cards narrow each keystroke, no "Searching…", no flash. Network tab shows no request while typing.
2. Change Sort: matching cards reorder; search text stays.
3. Type something with no match: "No participants match this search." with Clear search. Clear restores all.
4. Reload with `?q=` in the address: box pre-filled and list filtered.
5. Repeat 1, 3, 4 on Units (then change a filter and toggle Show archived) and Drivers.

See [contracts/search-behavior.md](contracts/search-behavior.md).
