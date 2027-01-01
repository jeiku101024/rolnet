# Research: Approve and Reject Button Redesign

## R1. Where the pending state lives

- **Decision**: A client component `StaffRowActions` holds one `busy` value per row (`"approve" | "reject" | "deactivate" | null`) and calls the server actions inside `startTransition`.
- **Rationale**: `useFormStatus` only reports its own form, so it cannot lock the sibling button. One row-level state locks both buttons (FR-007) and a ref guard drops a second press in the same tick (FR-008), the same pattern as `useActionForm`.
- **Alternatives**: `useFormStatus` per button (sibling stays clickable); disabling through CSS only (does not stop a keyboard double press).

## R2. Updating the screen without a redirect

- **Decision**: The page's three server actions return `{ ok }` instead of calling `redirect`. `staffChange` already runs `revalidatePath("/settings/staff")`, so the server returns the fresh row in the same response and the table updates in place. Search, sort and page stay because nothing navigates (FR-012).
- **Rationale**: The redirect re-loaded the whole page, so there was no button state to animate and the scroll position and focus were lost.
- **Alternatives**: keep the redirect and show a spinner until the page loads (no row tint target, flashes the whole page); `router.refresh()` after the call (extra round trip, not needed since the action already revalidates).
- **Trade-off**: the old no-JavaScript fallback (plain form post plus redirect) is given up. The app already requires JavaScript (sliding tabs, dialogs, save feedback), so this is accepted.

## R3. Row tint on success

- **Decision**: Put `data-record-id={user_id}` on the row and call `useSaveFeedback()`'s `markSaved(userId)` after a successful change.
- **Rationale**: This is the existing save-feedback glow (`row-saved`, 900 ms, fade-only under reduced motion). The row's text changes (status badge), so the provider lights it when the refreshed row lands. It follows the row if it is re-created.
- **Alternatives**: a new highlight class (duplicates the existing motion language).

## R4. Button styles

- **Decision**: Add one `success` variant to `components/ui/button.tsx` (filled `bg-ok`, `text-canvas`, darker on hover through `color-mix` like `secondary`). Reject uses the existing `destructive` variant (soft red fill, clearly secondary to Approve). Deactivate uses `outline`. All three use the default 44 px size, which meets the touch target.
- **Rationale**: Reuses tokens and variants; `text-canvas` on `bg-ok` flips correctly in light and dark (the dark `--token-ok` is light, the dark canvas is dark). The existing dark contrast test is extended to cover the pair so the choice is checked, not assumed.
- **Alternatives**: a bespoke class per button (violates "tokens from globals, shared components"); a new `--token-on-ok` token (only if the contrast test fails).

## R5. Cursor, hover, pressed, focus, busy

- **Decision**: `cursor-pointer` on enabled buttons; hover changes the fill; the base button already translates 1 px on press and shows a focus ring. While busy the buttons use `aria-disabled` (not `disabled`) with `cursor-not-allowed opacity-50`, and their click handler returns early. The pressed button also shows `SavingLabel` and `aria-busy`.
- **Rationale**: The base style has `disabled:pointer-events-none`, which hides the cursor, so a true `disabled` attribute could not show a blocked pointer (FR-006). `aria-disabled` keeps focus on the button, so keyboard users are not thrown off it mid-save.
- **Reduced motion**: `motion-reduce:active:translate-y-0` removes the press nudge; `SavingLabel` gets `motion-reduce:animate-none`, leaving a static spinner beside the "working" label; the row tint already fades only (FR-013).

## R6. Failure handling

- **Decision**: On `{ ok: false }` or a thrown error, clear the busy state and show a `role="alert"` message in the actions cell using the action's own message (for example "Could not approve this account. Reload the page and try again.") and, for a refused last-owner change, the existing sentence "At least one owner account must stay approved." Use `clientErrorMessage` for dropped connections. The notice clears on the next press.
- **Rationale**: Keeps the existing wording (FR-011) and guarantees the buttons never stay locked after a dropped connection (edge case).
- **Alternatives**: a toast (no toast library for this flow in use; inline is visible on a phone next to the row).

## R7. What tests can cover

- Demo mode has no staff rows and `refuseInDemo()` blocks changes, and the constitution and memory rules say no local Supabase. Behavior is therefore unit-tested with mocked actions (busy state, single send, success tint call, failure notice, reduced-motion classes). The e2e spec checks what demo mode can render (page loads at 360 px with no horizontal scroll) and is skipped for row assertions when no pending row exists.
- A manual walkthrough against `rolnet-dev` (register a test staff account, approve, reject, deactivate) is listed in `quickstart.md`.
