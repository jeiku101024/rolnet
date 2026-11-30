# Research: Page Skeleton Loading

## R1. Where do loading states come from today?

- **Decision**: Keep the existing `loading.tsx` per route as the mechanism; change only what they render.
- **Rationale**: Every screen route already has one (all re-export `PageLoading`), and the app shell keeps the sidebar and header on screen while `{children}` loads, so the skeleton only fills the main area. The root layout wraps the shell in `Suspense`, so no new boundaries are needed.
- **Alternatives**: Adding per-component Suspense inside pages (more invasive, risks changing data flow); a client-side global loading bar (does not mirror content, not what was asked).

## R2. One generic skeleton or one per page shape?

- **Decision**: Shared primitives plus one composition per page shape (about 8), not one per route.
- **Rationale**: The inspection found distinct shapes (table list, paged list, daily card board, detail variants, dashboard bands, two-pane documents, sinking-fund views, forbidden). A single generic skeleton would cause visible layout jumps (FR-009); one per route duplicates code.
- **Alternatives**: One generic list skeleton for everything (rejected: jumps); pixel-exact copies per route (rejected: maintenance cost).

## R3. Pages whose layout depends on `?view=`

- **Decision**: Units, Remittances and Sinking fund show the skeleton of their default view. `loading.tsx` cannot read search params, and the default is what most navigations land on.
- **Rationale**: An approximate skeleton is allowed by the spec; the cost of a mismatch is a short layout change, not wrong data.
- **Alternatives**: A neutral frame (header plus generic rows) for these three pages (acceptable fallback if the default views turn out to differ too much).

## R4. Auth screens

- **Decision**: `login/loading.tsx` and `register/loading.tsx` return `null`.
- **Rationale**: The auth layout already renders the logo and card outside the page slot, so any placeholder there appears underneath a finished card. The only thing to remove is the "Loading…" text.
- **Alternatives**: Duplicate form-card skeleton (rejected: duplicate card).

## R5. Redirect-only routes

- **Decision**: Maintenance, per-unit Maintenance and Document detail get no skeleton; `/` keeps `app/loading.tsx` with a minimal skeleton.
- **Rationale**: They call `redirect`/`permanentRedirect`, so no screen is ever rendered. The earlier assumption that they lacked a loading state was a gap in the original spec, corrected in spec.md.

## R6. Accessibility and motion

- **Decision**: One hidden `role="status"` text per skeleton, `aria-busy` on the wrapper, `aria-hidden` on placeholders, `motion-reduce:animate-none`.
- **Rationale**: Matches FR-006/FR-007 and DESIGN.md Motion rules (reduced motion removes looping). Pulse uses opacity only, which DESIGN.md allows.

## R7. Testing

- **Decision**: Vitest renders each loading component for structure and a11y rules; Playwright delays navigation responses to observe the skeleton at 360 px and checks no horizontal overflow.
- **Rationale**: Real latency is not controllable, so response delay through route interception is the reliable way; the hidden-pane hydration issue in this repo (see memory) means verification uses Playwright, not the preview pane.
