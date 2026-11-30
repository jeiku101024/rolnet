# UI Contract: Auth Form State and Button

## Server actions (`app/(auth)/actions.ts`)

| Action | Signature | On failure | On success |
|---|---|---|---|
| `submitLogin` | `(prev: LoginState, formData) => Promise<LoginState>` | returns `{ code, email }` | `redirect("/")` |
| `submitRegistration` | `(prev: RegisterState, formData) => Promise<RegisterState>` | returns `{ code, displayName, email }` | `redirect("/login?registered=1")` |

- `LoginState = { code?: string; email?: string } | null`
- `RegisterState = { code?: string; displayName?: string; email?: string } | null`
- The password is never returned. No credential is placed in any URL.
- Underlying `signIn` / `registerStaff` behavior and messages are unchanged.

## SubmitButton (`components/auth/submit-button.tsx`)

| Prop | Meaning |
|---|---|
| `idleLabel` | Label when idle ("Sign in", "Submit registration") |
| `pendingLabel` | Label while pending ("Signing in…", "Submitting…") |

Behavior: while pending the button is `disabled`, has `aria-busy="true"`, shows a spinning `Loader2` (`aria-hidden`) before the label; size stays `h-11 w-full`. Returns to idle when the action settles with an error. Spinner stops under reduced motion.

## Page behavior

- After failure: error alert appears (role `alert`), email/name keep their values, password is empty and focused.
- `?error=` and `?registered=1` URL parameters keep their current meaning.
