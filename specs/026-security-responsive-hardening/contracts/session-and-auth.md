# Contract: Session, Return Path, Passwords, Registration (FR-019b, FR-019c, FR-019e; R3–R5)

## `safeReturnPath(raw: string | null, origin: string): string` — `lib/auth/return-path.ts`

| Input | Output |
|-------|--------|
| `null`, `""` | `/` |
| `/remittances?date=2026-12-01` | the same string |
| `//evil.com`, `/\evil.com`, `/\t/evil.com`, `https://evil.com`, `javascript:…` | `/` |
| any value containing a backslash, a control character (`\x00`–`\x1f`, `\x7f`), or one that resolves to a different origin | `/` |
| `/login…`, `/register…` (would loop) | `/` |

It is used by `app/api/auth/callback/route.ts` and by the sign-in action, which reads `?next=`.

## Idle sign-out (proxy)

| Condition, for a request that is not static and not `/api/cron/*` | Behavior |
|----------------------------------------------------|----------|
| No Supabase session | Passes through unchanged. |
| Session present, `rolnet_seen` present and less than 12 hours old | Passes through, with `Cache-Control: private, no-store`. |
| Session present, `rolnet_seen` 12 hours to 7 days old | Passes through and refreshes `rolnet_seen`. |
| Session present, `rolnet_seen` missing (expired after 7 days, or a first visit after rollout) | `supabase.auth.signOut()`, then clears the auth cookies and `rolnet_seen`. A page request gets a 307 redirect to `/login?next=<path+query>&reason=idle`. An `/api/*` request gets 401 `{ error: { code: "SESSION_EXPIRED", message: "You were signed out after 7 days without use. Sign in again." } }`. |

**Form saves (server actions)**: requests carrying the `Next-Action` header are never answered with
a 307 redirect from the proxy, because the browser would see a broken save.

On `"signout"`:

1. The proxy signs out, clears the cookies on both the request and the response, sets the request
   header `x-rolnet-idle: 1`, and lets the request continue.
2. The action's first line is its guard (`requireApprovedSession` / `requirePermission`). It now sees
   no session and calls `redirect("/login?reason=idle&next=<path of the page the form was on>")`.
   The guard reads the path from the `Referer` header and passes it through `safeReturnPath`.
3. Because the guard runs before any write, **nothing is saved**. The user lands on sign-in with the
   7-day message and returns to the same page after signing in.

Requirement on every write action: the guard call MUST come before the first database write. T045
checks this statically.

The sign-in page shows "You were signed out after 7 days without use. Sign in to continue." when
`reason=idle`. After a successful sign-in, the user goes to `safeReturnPath(next)`.

## Password rule (registration only)

- Length 10–72 characters.
- The password must not appear, case-insensitively, in `COMMON_PASSWORDS` (about 200 entries).
- Error messages:
  - Too short: "Use at least 10 characters."
  - Too common: "This password is too common. Choose a less common one."
- Sign-in does not apply this rule.

## Registration reply

Every registration attempt that passes validation gets the same reply: "Thanks. If this email can
be used, you'll be able to sign in once the owner approves your account." This applies whether the
email is new, already registered, or rejected by Supabase. Only rate-limit and network errors show a
different, retry-type message.

## Staff approval actions

`approveStaff`, `rejectStaff`, and `setStaffStatus`:

- They first call `requirePermission("manage_users")`, then `z.uuid().parse(userId)`.
- RPC errors are returned as `ActionError`, and the settings page shows them.
