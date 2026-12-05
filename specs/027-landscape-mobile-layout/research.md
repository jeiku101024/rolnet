# Research: Landscape Layout on Mobile Devices

All Technical Context items were known from the repository; there were no open
`NEEDS CLARIFICATION` items. These are the design decisions the plan depends on.

## R1. How to detect "landscape on a phone"

- **Decision**: A media query on height only: `(max-height: 500px)`, exposed as a Tailwind v4
  custom variant `short` and mirrored by a `useCompactHeight` hook.
- **Rationale**: Clarified in the spec (Q2: any screen 500 px tall or less). Phones in landscape
  are 360 to 440 px tall but 740 to 956 px wide, above the current `md` (768 px) breakpoint, which
  is why they get the desktop layout today. Height is the property that actually describes the
  problem. `orientation: landscape` alone would also match large tablets and desktop windows.
- **Alternatives considered**: `orientation: landscape` plus `pointer: coarse` (rejected; the
  clarification chose height-only, and touch detection is unreliable on hybrid devices);
  600 px threshold (rejected; would catch small tablets and more laptop windows).

## R2. CSS-first versus JavaScript

- **Decision**: CSS decides everything it can (`short:` utilities and a few classes in
  `globals.css`). JavaScript is used only where a different component must render
  (rail vs sidebar vs sheet) and for header hide-on-scroll.
- **Rationale**: CSS responds to rotation instantly with no re-render or flash, and matches how
  the project already works (Tailwind tokens in `app/globals.css`).
- **Alternatives considered**: JS-only mode switch with a context provider (rejected; causes a
  hydration flash on every load in landscape and needs wiring into every component).

## R3. Navigation pattern

- **Decision**: Slim icon rail (4 rem) in compact height; tapping its top button opens the existing
  left `Sheet` with full labels, user name, role and Logout. Per-icon tooltips on hover and focus.
- **Rationale**: Clarified in the spec (Q1). Reusing the `Sheet` that already serves narrow phones
  avoids a second expanded-menu implementation. Touch devices have no hover, so "labels on demand"
  is delivered by the expand button; tooltips cover keyboard and mouse users. Active page is shown
  with the same brand-soft highlight used today.
- **Alternatives considered**: Rail that expands in place and pushes content (rejected; shifts the
  layout under the user's finger); long-press labels (rejected; browsers use long-press for
  context menus on links, so it is not reliable).

## R4. Header hide-on-scroll

- **Decision**: In compact height the header is a 2.5 rem sticky bar that translates out of view
  on scroll down and back on scroll up; it stays visible at the top of the page, while it holds
  keyboard focus, and without animation under `prefers-reduced-motion`.
- **Rationale**: Clarified in the spec (Q3). Uses `window` scroll with a small threshold to avoid
  jitter, `transform` only (no layout work), and the existing motion tokens.
- **Alternatives considered**: Always-fixed thin header (rejected by clarification); no header
  (rejected; clock and theme toggle would need a new home).

## R5. On-screen keyboard and short dialogs

- **Decision**: Set the page viewport to `viewport-fit=cover` and `interactive-widget=resizes-content`
  through Next's `viewport` export; size dialog panels with `dvh`; add a focus handler that scrolls
  an edited field to the centre of its scroll container on browsers that do not resize on keyboard
  open.
- **Rationale**: Android Chrome honours `resizes-content`, so `dvh` units shrink with the keyboard
  and the dialog's own scroll area keeps the field and the save control reachable. iOS Safari does
  not, hence the handler. Next 16 documents these viewport keys in
  `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-viewport.md`
  (to be re-read before editing `app/layout.tsx`, per AGENTS.md).
- **Alternatives considered**: `visualViewport` resize listeners everywhere (rejected; more code
  and more bug surface than the CSS approach).

## R6. Pickers and the driver dropdown

- **Decision**: Leave native `<select>` elements alone; apply collision padding and an
  available-height limit to Base UI popovers and menus (date picker, dropdown menu).
- **Rationale**: The driver list in the screenshot is a native select. On real phones the browser
  or OS draws it as a screen-fitted picker; the very tall list in the screenshot is a desktop
  emulation artifact. Replacing it would add a custom control for no real-device gain and would
  risk accessibility regressions.
- **Alternatives considered**: Replace the select with a custom combobox (rejected; out of scope
  and higher risk). If the real-phone walkthrough shows a problem, it becomes a separate feature.

## R7. Two-column forms

- **Decision**: A `.field-grid` utility (one column, two at `sm` as today, two at `short`) plus
  `.field-wide`; widen dialog panels to `max-w-2xl` at `short`.
- **Rationale**: Clarified in the spec (Q4). Five form groups already use `sm:grid-cols-2`; the
  utility keeps their portrait behaviour and extends it to short landscape screens narrower than
  640 px. Touch size is untouched.
- **Alternatives considered**: Per-form edits only (rejected; repeats the same classes everywhere).

## R8. Card grids

- **Decision**: One `.board-grid` class: 1 column; `md` 2; `desk` 4; and at `short` 2 columns from
  740 px and 3 from 900 px (clarified in Q5). Used by Units daily, Remittances daily and their skeleton.
- **Rationale**: Removes three copies of the same Tailwind string, and the skeleton matches the
  loaded page so nothing jumps (FR-018). Widths 740 to 767 px (small phones in landscape) get 2
  columns instead of the single column they get now.
- **Alternatives considered**: Auto-fit grid with a minimum card width (rejected; the column counts
  were specified explicitly and must be testable).

## R9. Spacing

- **Decision**: In `short`, override the spacing custom properties (`--space-page-x`,
  `--space-section-y`) and the page-header, workspace and card padding in `globals.css`. Font
  sizes and `--space-touch` are not changed.
- **Rationale**: The project already drives spacing through tokens, so no component edits are
  needed; honours "tokens only, no arbitrary sizes" and FR-015/FR-020.

## R10. Test strategy

- **Decision**: Add a Playwright project `landscape` (touch, four viewports) and one spec that
  asserts layout facts (overflow, element visibility and bounding boxes), plus unit tests for the
  two hooks and the rail. Keep the existing 360 px project and add a 1280 px desktop smoke check.
- **Rationale**: FR-021 and SC-006 require automatic coverage of landscape and no regressions.
  The existing e2e suite runs in demo mode; the new spec does too. A real-phone walkthrough
  remains a manual acceptance step (SC-007).
- **Alternatives considered**: Visual screenshot diffing (rejected; brittle and the project has no
  baseline-image workflow).
