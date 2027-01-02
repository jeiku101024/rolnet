# Quickstart: Validating Driver Form Polish

Prerequisites: `corepack pnpm install`; demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) is enough.

## Automated
```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e -g "form controls"
```
Expected: all pass; the new e2e checks that at 360 px and desktop the Add driver Role control is as tall and as wide as the Full name field, the Role options are equal width, and the Status dropdown arrow sits at least 8 px inside the right edge with text ending before it.

## Manual (360 px, landscape phone, desktop)
1. Drivers, Add a driver: Role fills its column, two equal halves with a divider, Primary selected; tap Backup, selection is obvious; Save still stores the chosen role.
2. Open every form or dialog with a dropdown (Add unit, Add expense, Add account, document form, report exports, remittance card, sinking fund transaction): the arrow has the same space from the right edge as the list toolbar dropdowns.
3. Pick a long option at 360 px: text is cut off before the arrow.
4. Disabled and error dropdowns keep their styling; toggle dark theme and reduced motion.
5. Keyboard: Tab to Role, arrow/space changes the option; screen reader announces "Role".
