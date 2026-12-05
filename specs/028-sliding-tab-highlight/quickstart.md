# Quickstart: Sliding Tab Highlight

## Automated

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e -- tests/e2e/tab-highlight.spec.ts
```

## Manual walkthrough (live dev server on :3000)

1. Units: press "Daily assignment view" then "List view". The yellow highlight glides and rests under the label.
2. Sinking fund: switch Transactions, Top participants, Participants (including jumping first to last). Also Total savings / Deposits and All time / Monthly / Weekly.
3. Open Add transaction and change the type; the highlight slides inside the dialog and does not fly in when the dialog opens.
4. Reload any page: the highlight is already under the selected option.
5. Resize to 360 px and to a landscape phone: the highlight stays aligned after rotating.
6. Turn on "reduce motion" in the OS: the highlight cross-fades in about 100 ms with no travel.
7. Tab to a toggle with the keyboard: the focus ring stays visible while switching.
