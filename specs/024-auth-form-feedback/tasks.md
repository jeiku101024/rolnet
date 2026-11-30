---

description: "Task list for sign-in and registration form feedback"
---

# Tasks: Sign-in and Registration Form Feedback

**Input**: Design documents from `/specs/024-auth-form-feedback/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/auth-form-state.md, quickstart.md

**Tests**: Included, because the plan's verification (retained values, focus, button states at 360 px) can only be proven in a browser, and R5 in research.md depends on a Playwright result.

**Organization**: Grouped by user story. Commands run through `corepack pnpm`. Read `node_modules/next/dist/docs/` for server actions and `useActionState` before coding (AGENTS.md).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [x] T001 Read the Next.js docs in `node_modules/next/dist/docs/` on server actions, `useActionState`, `redirect`, and form reset behavior; note anything that differs from `specs/024-auth-form-feedback/research.md`
- [x] T002 Read `components/auth/auth-stage.tsx` and `app/(auth)/layout.tsx`: both cards are mounted at once in a sliding stage (see `tests/e2e/ui-v2-auth.spec.ts`), so confirm the new state and focus logic is scoped to each card and an inactive (`inert`) card never steals focus

---

## Phase 2: Foundational (blocks all stories)

- [x] T003 [P] Create `components/auth/submit-button.tsx`: client component taking `idleLabel` and `pendingLabel`; uses `useFormStatus`; renders the existing `Button` (`className="w-full"`, `type="submit"`) with `disabled` and `aria-busy` while pending; shows `Loader2` from `lucide-react` (`aria-hidden`, `className="animate-spin motion-reduce:animate-none"`) before the label; no hex colors or arbitrary sizes; button height/width must not change between states
- [x] T004 Change `app/(auth)/actions.ts`: export `LoginState = { code?: string; email?: string } | null` and `RegisterState = { code?: string; displayName?: string; email?: string } | null`; `submitLogin(prev, formData)` returns `{ code, email }` on failure and `redirect("/")` on success; `submitRegistration(prev, formData)` returns `{ code, displayName, email }` on failure and `redirect("/login?registered=1")` on success; never return the password; email/name read from `formData` as strings (default `""`); underlying `signIn` / `registerStaff` in `app/actions/auth.ts` stay unchanged

**Checkpoint**: shared button and action state shapes exist; no screen uses them yet.

---

## Phase 3: User Story 1 - Keep what I typed after a failed sign-in (P1)

**Goal**: Same error message, email kept, password empty and focused, no credentials in the URL.

**Independent Test**: Submit `/login` with a valid email and wrong password; email stays, error shows, password is focused.

- [x] T005 [US1] In `components/auth/login-card.tsx`, switch the non-demo form to `useActionState(submitLogin, null)` and pass the returned `formAction` to `FormPanel` `action`; set the email input `defaultValue={state?.email ?? ""}`; keep the password input without a value
- [x] T006 [US1] In `components/auth/login-card.tsx`, show the error as `loginErrorMessage(state?.code ?? params.get("error") ?? undefined)` so state wins after a submit and URL codes (`pending`, `SESSION_EXPIRED`, …) still work; keep `?registered=1` and the demo hint unchanged
- [x] T007 [US1] In `components/auth/login-card.tsx`, add a ref on the password input and an effect keyed on `state` that focuses it when `state?.code` is set and this card is the active one (`pathname === "/login"`)
- [x] T008 [P] [US1] In `components/forms/demo-login-form.tsx`, confirm the email is retained on a wrong demo password (the form is not re-mounted); clear the password field and focus it on mismatch to match FR-003
- [x] T009 [US1] Add Playwright tests in `tests/e2e/auth-feedback.spec.ts` at a 360 px viewport: wrong password keeps the email, shows the existing message, empties and focuses the password, URL has no `email`/`password`; `/login?error=SESSION_EXPIRED` shows the session message with empty fields. If the email is lost after the action, apply the R5 fallback (controlled email state in `login-card.tsx`) and re-run

**Checkpoint**: Story 1 works alone with the old button label.

---

## Phase 4: User Story 2 - "Signing in…" feedback (P1)

**Goal**: Button shows spinner and "Signing in…", ignores repeat taps, returns to normal on error.

**Independent Test**: Submit on a throttled connection and watch the button.

- [x] T010 [US2] In `components/auth/login-card.tsx`, replace the sign-in `Button` with `SubmitButton` (`idleLabel="Sign in"`, `pendingLabel="Signing in…"`)
- [x] T011 [P] [US2] In `components/forms/demo-login-form.tsx`, add a `pending` state: set true when credentials match (before `window.location.assign("/")`, stays until navigation), false on mismatch; render the same spinner, "Signing in…" label, `disabled`, and `aria-busy` (reuse `SubmitButton` visuals, e.g. accept an optional `pending` prop in `components/auth/submit-button.tsx`)
- [x] T012 [US2] Add Playwright tests in `tests/e2e/auth-feedback.spec.ts`: delay the sign-in request, assert the button is disabled and reads "Signing in…" with `aria-busy="true"`, a second click makes one request, and it returns to "Sign in" enabled after the error; assert the button's bounding box is the same before and during loading

**Checkpoint**: Stories 1 and 2 deliver the full sign-in change (MVP).

---

## Phase 5: User Story 3 - Same behavior on registration (P2)

**Goal**: Name and email kept after a failure; "Submitting…" button; success lands on an empty sign-in form.

**Independent Test**: Submit `/register` with a 3-character password.

- [x] T013 [US3] In `components/auth/register-card.tsx`, use `useActionState(submitRegistration, null)`, `defaultValue` from `state?.displayName` and `state?.email`, password empty; show the existing message when `state?.code` is set or `?error=` is present (wording unchanged); focus the password field after a failure when `pathname === "/register"`
- [x] T014 [US3] In `components/auth/register-card.tsx`, replace the button with `SubmitButton` (`idleLabel="Submit registration"`, `pendingLabel="Submitting…"`)
- [x] T015 [US3] Add Playwright tests in `tests/e2e/auth-feedback.spec.ts`: failed registration keeps name and email, empties the password, shows the existing message; button shows "Submitting…" while pending; the sign-in form is empty after reaching `/login?registered=1` (mock the request, do not create real accounts)

---

## Phase 6: Polish and cross-cutting

- [x] T016 [P] Extend `tests/e2e/ui-v2-auth.spec.ts` or `tests/e2e/accessibility-mobile.spec.ts` (whichever already covers `/login`) with a 360 px check: no horizontal scroll on `/login` and `/register`
- [x] T017 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`, and `corepack pnpm check`; fix failures (no schema change, so `supabase test db` is not needed)
- [x] T018 Quickstart scenarios 1, 2, 5, 7, 8 are covered by `tests/e2e/auth-feedback.spec.ts` (all pass at 360 px); scenarios 3, 4, 6 (pending account, successful sign-in, demo mode) are not exercised

---

## Dependencies and Order

- T001-T002 first; T003 and T004 in parallel; both block all stories.
- US1 (T005-T009) and US2 (T010-T012) touch `login-card.tsx`, so do US1 first, then US2. T008 and T011 share `demo-login-form.tsx`: do T008 then T011.
- US3 (T013-T015) is independent of US1/US2 after Phase 2 but uses the same test file; run it after them.
- Polish last.

## Parallel Opportunities

- T003 with T004 (different files).
- T008 with T005-T007 (different files); T011 with T010.
- T016 with T013-T015 once the pages are done.

## Implementation Strategy

- **MVP**: Phases 1-4 (sign-in retains email, loading button). Validate with T009 and T012, then stop and demo if wanted.
- **Then**: US3 registration, then polish. Commit per story on `024-auth-form-feedback`.
