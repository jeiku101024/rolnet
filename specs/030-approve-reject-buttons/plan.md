# Implementation Plan: Approve and Reject Button Redesign

**Branch**: `030-approve-reject-buttons` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/030-approve-reject-buttons/spec.md`

## Summary

On Staff accounts (`app/(owner)/settings/staff/page.tsx`), replace the three plain outlined boxes
(Approve, Reject, Deactivate) with one client component, `StaffRowActions`, built on the shared `Button`.
Approve is a filled green `success` button, Reject uses the existing soft `destructive` button, Deactivate
the existing `outline` button; each has a lucide icon plus its label (FR-001, FR-002). Hover, pressed,
focus and busy states come from the shared button styles, with a pointer cursor, a blocked cursor while
busy, and no movement under reduced motion (FR-003 to FR-006, FR-013). A press calls the existing server
action inside a transition: the pressed button shows `SavingLabel` at once, both buttons of the row lock,
and a ref guard drops a second press (FR-007, FR-008). The actions return a result instead of redirecting;
`staffChange` already revalidates `/settings/staff`, so the row re-renders in place, and the component
calls `markSaved(userId)` so the changed row gets the existing tint (FR-009, FR-010). A refusal keeps the
row and shows the existing notice text beside the buttons (FR-011). Search, sort and page are untouched
because no navigation happens (FR-012). No schema, permission or dependency changes (FR-015, FR-016).

Decisions are in [research.md](research.md). UI contract: [contracts/ui.md](contracts/ui.md).

## Technical Context

**Language/Version**: TypeScript 5, React 19.3, Next.js 16.4 (App Router; vinext/Cloudflare Workers build)

**Primary Dependencies**: `@base-ui/react` Button (via `components/ui/button.tsx`), `class-variance-authority`,
`lucide-react` icons already in use, Tailwind CSS 4 tokens in `app/globals.css`. No new dependency.

**Storage**: N/A. The RPCs `approve_staff_registration`, `reject_staff_registration` and
`set_staff_account_status` are unchanged.

**Testing**: Vitest + Testing Library (states, single send, failure notice, reduced-motion classes),
Playwright on the mobile project (layout at 360 px; the demo build has no staff rows and refuses changes,
so the e2e covers what demo mode can show), plus the existing dark-token contrast test for the new filled
button colors.

**Target Platform**: Phone and desktop browsers, light and dark themes

**Project Type**: Web application (single Next.js monolith)

**Performance Goals**: Busy state visible within 100 ms of the press (SC-002): it is a synchronous state
change before the server call. Updated row within 1 s on a normal connection (SC-004).

**Constraints**: Only `opacity`, `scale`, `translate` animate; colors from tokens, no hex or arbitrary
sizes (DESIGN.md). 360 px viewport, touch target at least `--space-touch`. Owner-only rules stay on the
server (`requirePermission("manage_users")`, last-owner guard in the RPC).

**Scale/Scope**: 1 new component, 1 page edit, 1 new button variant, 1 small shared tweak
(`SavingLabel` stops spinning under reduced motion), 1 DESIGN.md paragraph, 1 unit test file, 1 e2e spec.

## Constitution Check

*GATE: passed before Phase 0 and again after Phase 1 design.*

| Principle | Result |
|-----------|--------|
| I. Free-Tier Sustainability | Pass. No new service or dependency. |
| II. Monolithic Simplicity | Pass. One client component over existing actions; no library, no new route. |
| III. Data Integrity and Auditability | Pass. Same RPCs, same audit and soft-state rules; no hard delete. Double-press is guarded in the UI and the RPCs stay idempotent per state. |
| IV. Mobile-First, Human-Centered Operations | Pass. 360 px is an acceptance case; plain labels and a plain-language failure notice. |
| V. Compliance Document Lifecycle | Not affected. |
| Quality gates | No schema change, so no migration or pgTAP. Lint, typecheck, unit tests required; phone-width check required. |

## Project Structure

### Documentation (this feature)

```text
specs/030-approve-reject-buttons/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── (owner)/settings/staff/page.tsx      # use StaffRowActions; actions return a result; row gets data-record-id
└── globals.css                          # none expected (existing tokens and row-saved glow)

components/
├── settings/staff-row-actions.tsx       # NEW client component
├── ui/button.tsx                        # add `success` variant; blocked cursor and reduced-motion press
└── forms/form-status.tsx                # SavingLabel: motion-reduce:animate-none

tests/
├── unit/staff-row-actions.test.tsx      # NEW
└── e2e/staff-buttons.spec.ts            # NEW (mobile project)

DESIGN.md                                # short paragraph: action buttons and their states
```

**Structure Decision**: Single Next.js project. The interactive part moves to a small client component
next to other feature components; the page stays a server component and passes the three server actions
in as props.

## Complexity Tracking

No constitution violations to justify.
