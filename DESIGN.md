# ROLNET design foundation

ROLNET uses an **operations ledger** direction: a warm paper-like work surface, compact rows, visible rules, and a small number of deliberate controls. Lists and tables carry the hierarchy. Cards, gradients, and ornamental shadows are not part of the foundation.

## Brand assets

The supplied assets in `public/brand/` are:

- `apple-touch-icon.png`
- `favicon.ico`
- `favicon.svg`
- `icon-192.png`
- `icon-512.png`
- `rolnet-icon.svg`
- `rolnet-logo.png`
- `rolnet-logo.svg`
- `rolnet-mark.svg`

The SVG source files contain the same brand palette. The application uses the assets without redrawing, recoloring, or distorting them:

- `rolnet-mark.svg`: compact tricycle mark for the mobile app header.
- `rolnet-logo.svg`: full mark and wordmark for the desktop header and sign-in screen.
- `rolnet-icon.svg`: square app icon and favicon source.

Clear space is at least one mark-stroke width around every logo edge. The mark is never rendered below 44px in the app header. The full logo is never rendered below 120px wide; the sign-in specimen uses 176px wide.

## Palette

The first four values are extracted directly from the supplied SVG assets:

| Token | Hex | Use | Contrast |
| --- | --- | --- | --- |
| `--color-brand` | `#FFC72C` | Primary action fill, active navigation, key highlights | `#0F1B2D` on brand: 11.08:1 |
| `--color-brand-dark` | `#1B2A41` | Brand text, rules with emphasis, dark header treatments | On `#FFFCF3`: 14.08:1; on white: 14.44:1 |
| `--color-ink` | `#0F1B2D` | Main text and dense data | On `#FFFCF3`: 16.85:1; on white: 17.28:1 |
| `--color-surface` | `#FFFFFF` | Inputs and document surfaces | `#0F1B2D` on surface: 17.28:1 |
| `--color-canvas` | `#FFFCF3` | Warm neutral page background derived from the logo yellow | `#526174` on canvas: 6.16:1 |
| `--color-rule` | `#D8DEE7` | Thin dividers and table rules | Non-text structural color |
| `--color-muted` | `#526174` | Supporting copy and metadata | On canvas: 6.16:1; on white: 6.32:1 |
| `--color-focus` | `#7A4B00` | Focus rings and accessible links on light surfaces | On canvas: 7.22:1; on white: 7.41:1 |
| `--color-ok` | `#246B4A` | Compliant status; also the Remittances "Free" tag (feature 031: the Primary tag's chip in `--color-ok` on `--color-ok-soft`, no icon) | On `#E7F3EC`: 5.62:1; on white: 6.41:1 |
| `--color-warn` | `#8A5100` | Expiring-soon status | On `#FFF1D6`: 5.77:1; on white: 6.45:1 |
| `--color-danger` | `#A33F3B` | Expired or overdue status | On `#FBE9E8`: 5.38:1; on white: 6.30:1 |
| `--color-info` | `#1F4F7A` | Informational tags (the Remittances "Primary" driver tag) on `--color-info-soft` `#E6EEF7` | On `#E6EEF7`: 7.30:1; on white: 8.54:1 |
| `--color-violet` / `--color-violet-soft` | `#5B3F8C` / `#EFE9F7` | Sinking fund Interest share tag | 7.0:1 on soft |
| `--color-orange` / `--color-orange-soft` | `#8F4300` / `#FFEADB` | Sinking fund Savings withdrawal tag | 6.0:1 on soft |
| `--color-gold`, `--color-silver`, `--color-bronze` and their `-soft` tints | `#7A5A00`/`#FFF3C2`, `#4A5565`/`#ECEFF3`, `#7A4A22`/`#F6E6D8` | Top participants trophies (always with a text label) | 4.5:1 or better on soft |
| `--color-chart-deposit` / `--color-chart-loan` / `--color-chart-payment` | `#1A7F4E` / `#D97706` / `#2563EB` | Monthly Sinking fund chart bars (Deposits, Loans, Payments), always with a legend, a pattern fill (solid, hatch, dots), and a table alternative | Non-text: 5.0:1, 3.2:1, 5.2:1 on white |
| `--color-control-border` | `#7D8996` | Borders of interactive controls (search field, toolbar buttons, segmented control) | Non-text: on white 3.56:1; on `#FFF1BD` 3.15:1; on `#F3F4F6` 3.24:1 |

The yellow brand accent never carries white text. Status colors are deliberately separate from the brand accent and always appear with an icon and a text label; color is never the only status signal.

## Typography

- Geist Sans is the UI family: labels, headings, navigation, helper copy, and controls. It follows the supplied reference’s compact documentation-style grotesk.
- Geist Mono is the data family: body numbers, plate numbers, dates, and peso amounts.
- Data uses tabular figures for vertical scanning and reconciliation.
- The scale is `0.75rem`, `0.875rem`, `1rem`, `1.125rem`, `1.75rem`, and `2.25rem`.

## Layout and interaction

- Page horizontal padding is `1rem` on mobile and `2rem` from 768px upward.
- Touch targets are at least `44px` high.
- The base radius is 4px; the control radius is 6px. There are no pill-shaped controls.
- Shadows are absent except for the focus ring. Separation comes from rules and spacing.
- Remittances Daily view and the Units Daily assignment view lay out one card per unit (`.board-grid`: 4 per row from 1200px via the `desk` breakpoint, 2 from 768px, 1 on phones; see "Compact height" for landscape phones). Each card is one unit of work, so it is a deliberate exception to "Do not put every element in a rounded card". Saved (locked) and blocked cards use the muted background. A Free day (feature 031) swaps the Rental amount for the green Free tag and blocks Payment received (muted background, disabled, with the helper text "Nothing to remit on a free day."); a saved Free card shows "Nothing owed" where other cards show the balance badge. In the Monthly and Weekly reports (feature 034) a Free day is one merged "FREE" cell across Rental, Deposit and Allowance, centered, bold, on `bg-muted` in the preview and light gray in the file.
- Mobile is a single-column ledger with horizontal table overflow where a data table requires it. Desktop expands into two-column specimen groups.
- Keyboard focus is visible with the darker brand-derived focus color.
- Feature 037: form dropdowns (`Select` in `components/ui/form-field.tsx`) draw their arrow inside the field (`pr-9`, arrow at `right-3`), like the list-toolbar `FilterSelect`; long text is truncated before it. In-form segmented selectors (Role, Absence type) use `SegmentedToggle fill`: full column width, equal options split by a `control-border` divider, the height and radius of a text field. Toolbar view switchers stay compact.

## Compact height: landscape phones (feature 027)

- Any screen 500px tall or less (a phone turned sideways, or a short desktop window) uses the compact layout, whatever its width. The threshold lives in one place, the `short` variant in `app/globals.css` (and `COMPACT_HEIGHT_PX` in `hooks/use-compact-height.ts`, checked equal by a unit test). Use `short:` in components and `@variant short` in CSS.
- The 16rem sidebar is replaced by a 4rem icon rail (`--rail-width`). Each icon has an accessible name and a tooltip on hover and focus; the rail's top button opens the full labelled menu (user name, role, Logout) in the same slide-over used on narrow phones.
- The header is `2.75rem` (`--shell-header-height-short`, equal to the touch target) and shows only the date and time and the theme toggle. It hides while scrolling down and returns on scroll up, at the top of the page, and while it holds keyboard focus.
- Page padding, section spacing, page-header and form padding shrink one step. Type sizes and the 44px touch target do not change.
- Dialogs fit `100dvh`, keep the title row in view and scroll their own body; the on-screen keyboard shrinks the layout (`interactive-widget=resizes-content`) and a focus handler centres the field being edited where the browser does not.
- Forms use `.field-grid` (two columns from 40rem and on short screens; `.field-wide` spans both) or `.field-pair` (two side by side only on short screens). Card pages use `.board-grid`: 1 column on phones, 2 from 768px, 4 from 1200px; on short screens 2 from 740px and 3 from 900px.
- Native `<select>` lists are drawn by the phone's own picker and are left alone.

## List toolbar on phones (feature 036)

- One row: search (takes the free width), Filters, a "more" (⋯) menu only where the page has secondary actions, then Add. Add is a 44 px plus icon below `sm` (`components/ui/add-button.tsx`; its full name is always the accessible name and a tooltip) and keeps its text from `sm` up or when `labelled`.
- Filters is a 44 px icon with a count badge. It opens a bottom sheet (`SheetContent side="bottom"`) holding the date choice, every filter and the page's on/off toggles (Units "Show archived"), with Reset and Apply. Escape, an outside tap, the Close button and the browser Back button close it without applying.
- Active filters are small removable chips on one scrollable line; "Clear all" shows only while one is on. Count, links and Sort share one slim line; Sort is a small select.
- From `sm` up the date button and inline filter panel stay. Page-owned toggles are passed as `toggles` on `listView`; secondary actions as `secondary`.

## Never do

- Do not use Inter, Roboto, Arial, or generic system fonts.
- Do not put white text on the yellow brand accent.
- Do not use the brand accent to mean warning, expiry, or error.
- Do not communicate status with color alone.
- Do not add gradients, glassmorphism, emoji icons, or decorative shadows.
- Do not put every element in a rounded card.
- Do not use all-caps eyebrow labels as generic decoration.
- Do not use middle-dot strings as a substitute for information hierarchy.
- Do not introduce component-level hex colors, arbitrary font sizes, or arbitrary spacing values; consume the variables in `app/globals.css`.

## Motion (feature 018)

- Motion is minimal and never delays input. Only `opacity`, `scale` and `translate` animate; nothing animates `width`, `height`, `top` or `left`.
- Timings come from the `--motion-*` tokens in `app/globals.css`: enter 180 ms, exit 120 ms, form swap 320 ms, row highlight 900 ms, all on `--motion-ease-out`.
- Pop-ups (dialog, alert dialog, sheet, popover, menu, toast) use the `motion-popup` / `motion-backdrop` classes with Base UI's `data-starting-style` and `data-ending-style`. Tooltips fade only (`motion-fade`).
- Save feedback: the submit button shows a spinner while saving (`SavingLabel`); a successful save tints only the changed row through `markSaved(id)` and the row's `data-record-id`; a failed save plays nothing.
- The sign-in/register cards slide in a two-panel track; the background is three drifting shapes that pause when the tab is hidden.
- Segmented controls (`ToggleGroup`) move one yellow indicator with `translate` and `scale` over `--motion-slide` (260 ms); it never slides on first display. Under reduced motion it cross-fades in 100 ms with no travel.
- Row action buttons (Staff accounts, feature 030): Approve is the filled `success` button, Reject the soft `destructive` one, Deactivate `outline`; each has an icon plus its label. While a change is saving every button of the row uses `aria-disabled` (blocked cursor, dimmed), the pressed one shows `SavingLabel`, and the refreshed row glows through `markSaved`.
- `prefers-reduced-motion: reduce` removes movement and looping; only short fades remain.

## Loading states (feature 025)

- Every screen route's `loading.tsx` renders a page-shaped skeleton from `components/skeletons/`, built from the primitives in `components/ui/skeleton.tsx`; the plain text "Loading…" is not used for page loads.
- The static eyebrow and title are real text; descriptions, counts and record-dependent titles are pulse bars.
- Placeholders are `aria-hidden`, hold no links, buttons or inputs, and pulse only when motion is allowed (`motion-reduce:animate-none`). `SkeletonPage` adds the single hidden "Loading" status.
- Sign-in and register render nothing in `loading.tsx` because the auth layout already shows the card.
- Filter, search and paging changes inside an open page do not show skeletons.

## Dark theme (feature 018)

- The `dark` class on `<html>` is set before first paint by `lib/theme/theme-script.ts` from the saved choice (`localStorage` key `rolnet-theme`) or the device setting.
- Every `--token-*` has a dark value in the `:root.dark` block (screen only, so printing stays light). `tests/unit/dark-token-contrast.test.ts` keeps text at 4.5:1 and control borders and chart colors at 3:1.
- The toggle is a Light/Dark button with a "Match my device" menu item, in the public and signed-in headers.
- The navy logo sits on a light `brand-chip` in dark mode. Status meaning still comes from the icon and the label, never color alone.

## Logo placement (feature 018)

- Sign-in and registration: the animated full logo with the tricycle, ROLNET and JEFMAEJAKE (`rolnet-logo-jefmaejake-animated.svg`), centered above the card. The top-left of the signed-out header shows only the tricycle mark (`rolnet-mark.svg`).
- Signed-in app: the horizontal logo, tricycle with ROLNET at its side (`rolnet-logo-horizontal-animated.svg`), centered in the sidebar header and, on phones, in the top bar.
- Every logo has a light and a dark artwork (`*-dark.svg`); `BrandLogo` renders both and the `dark` class on `<html>` shows the right one. Printing always uses the light artwork.
- The signed-in top bar and the sidebar header share `--shell-header-height` (6.25rem) so their bottom borders line up.
