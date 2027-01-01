# Quickstart: validating the button redesign

## Automated

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e --project=mobile tests/e2e/staff-buttons.spec.ts
```

Expected: all pass; the staff unit tests cover the busy state, the single send on a double press, the
success tint call, the failure notice and the reduced-motion classes. No schema change, so no `supabase test db`.

## Manual walkthrough (live dev server on :3000, Supabase project `rolnet-dev`)

1. Register a test staff account on `/login`, then sign in as owner and open Settings > Staff accounts.
2. At a 360 px viewport, confirm Approve (filled green, check icon) and Reject (soft red, x icon) look like buttons and fit side by side or wrapped, without horizontal scroll (FR-001, FR-002, FR-014).
3. Hover each button: pointer hand and a fill change. Press and hold: pressed look. Tab onto each: focus ring (FR-003 to FR-005).
4. Press Approve: the spinner and "Approving…" show at once, Reject dims with a blocked cursor, the badge flips to approved, Deactivate appears, and the row glows (FR-007, FR-009).
5. Repeat with a second pending account and press Reject: the row stays, shows rejected, glows (FR-010). Reload: it follows the current filter.
6. Press Deactivate on an approved account: status becomes deactivated, row glows. Try it on the only owner's own flow to confirm the refusal notice and unchanged row (FR-011, FR-015).
7. Double-tap Approve quickly: exactly one change (SC-003). Turn on the OS "reduce motion" setting: spinner is static, no press nudge, glow fades only (FR-013).
8. Type a search and pick a sort before pressing a button: both are still set afterwards (FR-012).
