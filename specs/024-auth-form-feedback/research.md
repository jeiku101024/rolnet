# Research: Sign-in and Registration Form Feedback

## R1. How to keep values after a failed submit

- **Decision**: `useActionState` with the server action returning the non-secret field values; inputs use `defaultValue` from that state.
- **Rationale**: Today's `redirect('/login?error=…')` reloads the page, which empties fields. The app already uses `useActionState` (`components/navigation/logout-button.tsx`), so this is the established pattern and needs no new dependency. Returning only email/name keeps the password out of the response (security, FR-003).
- **Alternatives considered**:
  - Put the email in the redirect URL: rejected, it leaks the email into history, logs, and shares (FR-012).
  - Client-only `fetch` + manual state: rejected, loses progressive behavior and duplicates the same-origin check and session cookie handling already in the server action.
  - Controlled inputs with `useState` only: React 19 resets form fields after an action, and relying on that interplay is less predictable than `defaultValue` from returned state.

## R2. Pending state for the button

- **Decision**: shared `SubmitButton` using `useFormStatus` (works under `useActionState` forms), with the existing `Button` and a `lucide-react` `Loader2` spinner.
- **Rationale**: `lucide-react` and the same pending pattern ("Signing out…") already exist; no new animation library (CLAUDE.md rule). Tailwind `animate-spin` with `motion-reduce:animate-none` is enough.
- **Alternatives considered**: per-form copy of the pending logic (duplication across 3 forms); a new spinner component library (forbidden).

## R3. Keeping URL-based errors

- **Decision**: keep reading `?error=` for guard redirects (`pending`, `rejected`, `deactivated`, `SESSION_EXPIRED`) and `?registered=1`; state from the action takes precedence after a submit.
- **Rationale**: Route guards redirect to `/login?error=…` from elsewhere; removing that would break them. Success redirect `/login?registered=1` stays so the sign-in form starts empty (spec Story 3, scenario 3).

## R4. Focus the password field

- **Decision**: ref + effect on state change, focusing the password input when a sign-in error is returned.
- **Rationale**: `autoFocus` only fires on mount; the form re-renders in place now.

## R5. Open risk to verify

- React's post-action form reset vs `defaultValue`: confirm in Playwright that the email survives. If it does not, fall back to controlled email state in the card component (small, local change). Playwright is required rather than the hidden preview pane, which does not hydrate (see project memory).
