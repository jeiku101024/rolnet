# Quickstart: validating Add Multiple Participants

**Prerequisites**: `corepack pnpm install`; at least three drivers who are not sinking-fund participants (demo mode refuses writes, so use a real dev database).

1. `corepack pnpm dev`, sign in, open `/sinking-fund`, tap **Add participant**.
2. Pick two drivers: two chips appear, the name box is not filled, **Save 2 participants** is enabled.
3. Tap × on one chip: it disappears with no leftover name.
4. Tap **Add all drivers**: every available driver appears once; drivers already chipped are not repeated.
5. Under **Other names**, tap **Add another name** twice and type two names; save. Expect one toast, all participants on the list, drivers tagged "Driver".
6. Reopen and try: the same name twice, an existing participant's name, a driver's name typed by hand. Each flags the row and saves nothing.
7. At a 360 px viewport with 50 entries, Save stays reachable and nothing scrolls sideways.

**Automated**: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`; pgTAP `480_sf_add_participants.sql` against `rolnet-dev` (ask first).
