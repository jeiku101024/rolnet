# Implementation Plan: Sign-in and Registration Form Feedback

**Branch**: `024-auth-form-feedback` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/024-auth-form-feedback/spec.md`

## Summary

Failed sign-in and registration currently `redirect()` to `/login?error=CODE`, a full page reload that empties every field. The plan moves the two forms to React `useActionState`: the server action returns `{ code, email, displayName }` on failure (never the password), and the form re-renders in place with the same error message, the typed values restored, and the password field focused. A shared submit button reads the pending state and shows a spinning icon with "Signing in…" / "Submitting…". Success still redirects. Error codes that arrive by URL from route guards (`pending`, `SESSION_EXPIRED`, …) keep working unchanged. No schema, dependency, or new-component-library change.

## Technical Context

**Language/Version**: TypeScript, Next.js (App Router, server actions; read `node_modules/next/dist/docs/` before coding, per AGENTS.md), React 19

**Primary Dependencies**: existing only: `lucide-react` (already used, e.g. `LogOut`), shadcn `base-nova` `Button`, Tailwind tokens. Nothing added.

**Storage**: N/A (Supabase Auth is called exactly as today; no migration, no RLS, no pgTAP)

**Testing**: Vitest (unit for the pure helpers), Playwright (`tests/e2e`, 360 px viewport) for retained values, focus, and button states

**Target Platform**: Mobile-first web, Cloudflare Workers via vinext

**Project Type**: Web application (single monolith)

**Performance Goals**: loading state visible within 0.2 s of tap (SC-003); it is client-side so this is immediate

**Constraints**: 360 px usable; no hex colors/arbitrary sizes; password and email never in the URL (FR-012); error wording unchanged; `corepack pnpm check` (vinext) must still pass

**Scale/Scope**: 2 pages (`/login`, `/register`), 3 forms (login, demo login, register)

## Constitution Check

| Principle | Result |
|---|---|
| I. Free tier | Pass. No new service or dependency. |
| II. Monolith | Pass. Same app; changes limited to existing components and server actions. |
| III. Data integrity | Pass / N/A. No money, records, or deletion touched. |
| IV. Mobile-first, plain language | Pass. Saves retyping on phones; loading feedback; messages unchanged and still explain recovery. Must be verified at 360 px. |
| V. Compliance documents | N/A. |
| Workflow gates | No schema change, so no migration/pgTAP. Acceptance includes a 360 px check. |

Post-design re-check: still passes; the design adds no dependency and no data.

## Project Structure

### Documentation (this feature)

```text
specs/024-auth-form-feedback/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/auth-form-state.md
└── tasks.md            # created by /speckit-tasks
```

### Source Code (repository root)

```text
app/(auth)/actions.ts                      # submitLogin / submitRegistration become (prevState, formData) actions returning state
components/auth/login-card.tsx             # useActionState, defaultValue email, focus password, SubmitButton
components/auth/register-card.tsx          # same for name + email
components/auth/submit-button.tsx          # NEW shared: pending → spinner + label, disabled, aria-busy
components/forms/demo-login-form.tsx       # local pending state + SubmitButton-style loading
lib/auth/login-errors.ts                   # unchanged (reused for state codes)
tests/unit/                                # helper tests
tests/e2e/ui-v2-auth.spec.ts               # extend (or new auth-feedback.spec.ts)
```

**Structure Decision**: keep everything in the existing `components/auth` and `app/(auth)` files; add one small shared button component because login and register both need it.

## Design Notes

- **Server action state**: `{ code?: string; email?: string; displayName?: string }`. On failure return it; on success `redirect()`. The password is never included, so it cannot be echoed back (FR-003, FR-009).
- **Restoring values**: React 19 resets uncontrolled form fields after an action finishes, so inputs take `defaultValue` from the returned state rather than relying on the previous DOM value. This is verified in the Playwright test, which is the deciding check (see research.md).
- **Focus**: a ref on the password input and an effect keyed on the returned state focus it after a failure.
- **Error source**: the displayed code is `state.code ?? params.get("error")`; URL codes still cover guard redirects, and the state code takes precedence after a submit. Wording comes from `loginErrorMessage` as today; register uses its existing message.
- **Button**: `Loader2` with `animate-spin`, `aria-hidden`, plus `aria-busy` and `disabled` while pending; label swaps in place with fixed `h-11 w-full` so no layout shift (FR-011). `motion-reduce:animate-none` respects reduced motion.
- **Demo form**: client-only, so a `useState` pending flag set on a matching submit (stays until navigation) and cleared on mismatch; email retained because the form is not re-mounted on error.
- **Double submit**: disabled button plus the form action lock make one attempt (SC-004).

## Complexity Tracking

No constitution violations; nothing to justify.
