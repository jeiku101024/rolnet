# Tasks: Driver Form Polish (Role Selector and Dropdown Arrows)

**Input**: Design documents from `/specs/037-driver-form-polish/`

**Prerequisites**: plan.md, spec.md, research.md, contracts/ui-contract.md, quickstart.md

**Tests**: One Playwright spec (plan and quickstart call for it). No database changes, so no pgTAP and no `types/database.ts` change.

**Format**: `- [ ] T### [P] [US#] Description with file path` (`[P]` = different files, no dependency on an incomplete task)

## Phase 1: Setup

- [x] T001 Confirm the branch is `037-driver-form-polish` and record the baseline by running `corepack pnpm lint`, `corepack pnpm typecheck` and `corepack pnpm test`; all must pass before any edit.
- [x] T002 Reproduce the Role defect in demo mode at 360 px and desktop (Drivers, Add a driver) with Playwright or the browser preview, and note why the yellow indicator spans both options (measurement timing while the dialog opens, or the group not stretching); the finding drives T006.

---

## Phase 2: Foundational

No blocking prerequisites: both user stories edit different shared files and can start right after Phase 1.

---

## Phase 3: User Story 1 - Role selector looks divided and aligned (Priority: P1) 🎯 MVP

**Goal**: The Role control fills its column, has two equal options with a clear divider and obvious selected state, and matches the height and outline of the text fields beside it.

**Independent Test**: Open Add driver at 360 px and desktop; Role is as tall and as wide as Full name, the halves are equal, the divider is visible, tapping Backup makes it clearly selected, and Save still stores the chosen role.

- [x] T003 [US1] In `components/ui/segmented-toggle.tsx`, add the optional `fill?: boolean` prop (default `false`, so existing compact uses are unchanged) and pass it to `ToggleGroup`; `onChange`, `value`, `options` and `aria-label` behaviour stay exactly as they are.
- [x] T004 [US1] In `components/ui/toggle-group.tsx`, implement the fill layout: group is `flex w-full`, each item `flex-1`, min height 44 px (`touch-target`), control radius, outline and background from existing tokens (`border-control-border`, `bg-surface`), a 1 px `control-border` divider between items (utility classes or a token-based rule in `app/globals.css` next to `.seg-indicator`). No hex colours or arbitrary sizes.
- [x] T005 [US1] In `components/ui/toggle-group.tsx` and `app/globals.css`, make sure the indicator sits inside the pressed item with the same radius, keeps translate/scale-only motion and the reduced-motion fade, and does not cover the divider or the other option.
- [x] T006 [US1] Fix the root cause found in T002 so the indicator measures only the pressed item (re-measure after layout settles, e.g. when the dialog finishes opening); adjust `hooks/use-sliding-indicator.ts` only if needed and keep its resize re-measuring.
- [x] T007 [P] [US1] In `components/drivers/add-driver-dialog.tsx`, pass `fill` to the Role `SegmentedToggle` (line with `label="Role"`); keep `role` state, required marker and the saved `driverKind` value unchanged.
- [x] T008 [P] [US1] In `components/drivers/absence-dialog.tsx`, pass `fill` to the "Absence type" `SegmentedToggle`; keep its `onChange` reset of errors.
- [ ] T009 [US1] Check keyboard and screen-reader behaviour for the fill toggle (Tab, arrow/space selects one option, announced with its label) and that toolbar switchers (`components/remittances/view-toggle.tsx`, `components/units/units-view-toggle.tsx`, `components/sinking-fund/view-toggle.tsx`, `components/sinking-fund/top-view.tsx`) look the same as before.

**Checkpoint**: Role is fixed and independently verifiable.

---

## Phase 4: User Story 2 - Dropdown arrows have breathing room everywhere (Priority: P1)

**Goal**: Every form and dialog dropdown draws its arrow inside the field with the same right-hand space as list-toolbar dropdowns; long text never runs under the arrow.

**Independent Test**: Open each form or dialog with a dropdown at 360 px and desktop; the arrow is at least 8 px inside the right edge and a long selected option is cut off before it.

- [x] T010 [US2] In `components/ui/form-field.tsx`, change `Select` to render a `relative block min-w-0 w-full` wrapper around the native `<select>` with `appearance-none truncate pr-9` and a decorative `ChevronDown` (`lucide-react`, size 16, `pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted`, `aria-hidden`), copying `FilterSelect` in `components/ui/list-controls.tsx`. Caller `className` stays on the `<select>`; `name`, `defaultValue`, `disabled`, `aria-invalid` and other props pass through.
- [x] T011 [US2] Review every `Select` call site for layout breakage caused by the new wrapper (grid or flex parents, width classes): `components/drivers/absence-dialog.tsx`, `components/drivers/add-driver-dialog.tsx`, `components/drivers/driver-status-control.tsx`, `components/expenses/expense-form-fields.tsx`, `components/forms/document-form.tsx`, `components/forms/report-export-form.tsx`, `components/forms/status-select.tsx`, `components/remittances/daily-card.tsx`, `components/reports/expenses-download-form.tsx`, `components/reports/report-preview.tsx`, `components/reports/standings-download-form.tsx`, `components/settings/add-account-form.tsx`, `components/sinking-fund/dialogs/add-transaction-dialog.tsx`, `components/sinking-fund/participant-loans.tsx`, `components/units/add-unit-dialog.tsx`, `components/units/assignment-card.tsx`; fix any width or height class that no longer applies.
- [ ] T012 [US2] Verify disabled and `aria-invalid` states, dark theme and landscape phone layout keep their styling with the new arrow, and that clicking the arrow area opens the native picker.

**Checkpoint**: Both stories work independently.

---

## Phase 5: Polish and Cross-Cutting

- [x] T013 Add `tests/e2e/form-controls.spec.ts` (title contains "form controls"): at 360 px and desktop in demo mode, Add driver's Role control height and width equal the Full name field's, the two Role options are equal width, Backup becomes pressed on tap, the Status arrow sits at least 8 px inside the right edge, and there is no sideways scroll.
- [x] T014 Update `DESIGN.md` with a short note under "Layout and interaction": form dropdowns draw the arrow inside the field with `pr-9`, and in-form segmented selectors use the fill layout.
- [x] T015 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e` and `corepack pnpm check`; fix regressions in existing driver and list specs (`tests/e2e/drivers-list.spec.ts`, `tests/e2e/compact-phone-controls.spec.ts`, `tests/e2e/accessibility-mobile.spec.ts`).
- [ ] T016 Walk through `specs/037-driver-form-polish/quickstart.md` manually at 360 px, landscape phone and desktop, including reduced motion.

---

## Dependencies and Execution Order

- Phase 1 first. US1 and US2 touch different files and are independent; do them in either order or in parallel.
- Inside US1: T003 → T004 → T005 → T006 (same toggle files), then T007 and T008 in parallel, then T009.
- Inside US2: T010 → T011 → T012.
- Phase 5 after both stories; T013 needs T007 and T010.

## Parallel Example

```text
After Phase 1:
  Stream A (US1): T003 → T004 → T005 → T006 → T007 [P] + T008 [P] → T009
  Stream B (US2): T010 → T011 → T012
```

## Implementation Strategy

- **MVP**: User Story 1 (Role selector) alone is shippable; US2 is the second increment.
- Deliver US1, check it in the browser, then US2, then the e2e spec and design note.
- Each task keeps to existing tokens and components; no new libraries, no data changes.
