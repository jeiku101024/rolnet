# Quickstart: Validating Sign-in and Registration Feedback

## Prerequisites

- `corepack pnpm install`; `.env.local` set as in `docs/DEVELOPMENT.md` (or `NEXT_PUBLIC_DEMO_MODE=true`).
- Run with `corepack pnpm dev` (port 3000). Use Playwright, not the hidden preview pane, which does not hydrate.

## Scenarios (phone viewport 360 px)

1. **Wrong password keeps email** — open `/login`, enter a valid email and a wrong password, submit. Expect: the same "Email or password is incorrect…" message, email still filled, password empty and focused, URL still `/login` with no credentials in it.
2. **Loading button** — throttle the network, submit. Expect: the button shows a spinner and "Signing in…", is disabled, and a second tap does nothing; after the error it returns to "Sign in".
3. **Unapproved account** — sign in with a pending account. Expect: the pending message, email kept.
4. **Success** — valid credentials. Expect: "Signing in…" until the dashboard appears; returning to `/login` shows an empty form.
5. **Guard redirect** — visit `/login?error=SESSION_EXPIRED`. Expect: the existing session message, empty fields.
6. **Demo mode** — with demo mode on, enter a wrong password. Expect: demo message, email kept; correct credentials show "Signing in…".
7. **Register** — submit `/register` with a 3-character password. Expect: the existing error, name and email kept, password empty; button showed "Submitting…" meanwhile. A successful registration lands on `/login?registered=1` with empty fields.
8. **Layout** — at 360 px there is no horizontal scroll and the button does not change size between states.

## Commands

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
corepack pnpm check
```

No `supabase test db` needed: no schema change.
