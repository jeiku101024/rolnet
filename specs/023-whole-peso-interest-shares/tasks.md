---

description: "Task list for whole-peso interest shares"
---

# Tasks: Whole-Peso Interest Shares

**Input**: Design documents from `/specs/023-whole-peso-interest-shares/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/distribution-shares.md, quickstart.md

**Tests**: Included. The repo's definition of done requires lint, typecheck and tests to pass, plus pgTAP because a SQL function changes. Local Supabase is unavailable, so pgTAP runs against `rolnet-dev` through the rollback wrapper, and only after the owner approves.

**Organization**: Grouped by user story. US1 is the share rule (SQL and TypeScript mirror) and the Distribute pop-up. US2 is whole-peso display in history, details, participant history and Excel.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story the task serves (US1, US2)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: One shared formatter. No schema change.

- [X] T001 Add `formatWholePesos(centavos: number | bigint)` to `lib/money/centavos.ts`: when the value is a multiple of 100 return pesos with no decimals (for example `₱34`, built with `Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 })`), otherwise return `formatPesos(centavos)` so centavos are never hidden. Add unit cases to `tests/unit/` in a new `tests/unit/money-whole-pesos.test.ts`: `₱34`, `₱0`, `₱1,234`, and `₱50.50` stays `₱50.50`

---

## Phase 2: Foundational (Blocking Prerequisites)

None. The rule's two implementations are independent and sit inside US1.

---

## Phase 3: User Story 1 - Whole-peso shares that add up exactly (Priority: P1)

**Goal**: New distributions give every ticked participant a whole-peso share, the shares add up exactly to the fund, and any leftover under ₱1.00 goes to the largest saver. The pop-up previews the same shares the server records.

**Independent Test**: Fund ₱100, three equal savers: the pop-up reads ₱34, ₱33, ₱33 (total ₱100). Confirm; the fund is ₱0 and the ledger holds three interest shares totalling ₱100. Fund ₱100.50 with two equal savers: ₱50.50 and ₱50.

### Tests for User Story 1

- [X] T002 [P] [US1] In `tests/unit/sinking-fund-rules.test.ts` replace the case "rounds each share down and keeps the leftover centavos in the fund" and update the ₱300 and no-savings cases for the new `name` input and exact total. Cases (money via the `peso` fixture): (a) ₱100, three equal savers `a`,`b`,`c` → ₱34, ₱33, ₱33 with `remainder` 0 (extra peso to the first by name since savings tie and fractions tie); (b) ₱300 with savings ₱1,000/₱2,000/₱3,000 → ₱50/₱100/₱150; (c) ₱100 with savings ₱0 and ₱500 → ₱0 and ₱100, the ₱0 saver never gets a rounding peso; (d) ₱100.50 with two equal savers → first by name ₱50.50, other ₱50, `remainder` 0; (e) fund ₱0.50 with savings ₱10 and ₱20 → the larger saver gets ₱0.50, the other ₱0; (f) fund ₱0 or all savings ₱0 → all shares 0 and `remainder` equals the fund; (g) tie order: equal fractions go to larger savings first, then name ascending; (h) property check over a fixed set of generated fixtures (at least 200 deterministic combinations of 1 to 8 participants, savings ₱0 to ₱50,000 in centavos, funds from ₱0.01 to ₱5,000.99): total equals the fund, `remainder` is 0 when overall savings are positive, at most one share is not a multiple of 100, and no share differs from `fund × savings ÷ overall` by ₱2 or more; (i) results are identical when the input order is reversed; (j) a participant whose exact share is under ₱1 (for example ₱100 fund, savings ₱1 and ₱99,999) gets ₱1 only if their fraction is among the largest, otherwise ₱0; (k) names that differ only by case or accents (`"Zoe"`, `"zoe"`, `"Álvaro"`, `"Alvaro"`) with equal savings are ordered by plain character code (`"Alvaro" < "Zoe" < "zoe" < "Álvaro"`), matching SQL `collate "C"`
- [X] T003 [P] [US1] Create `supabase/tests/constraints/460_sf_whole_peso_shares.sql` (pgTAP, same style and rollback-safe setup as `440_sf_proportional_distribution.sql`): calling `sf_distribute_interest` as owner with a ₱100 fund and three equal savers records shares of ₱34/₱33/₱33 in `sf_distribution_participants` and matching `interest_share` rows; `total_distributed_centavos` equals `available_before_centavos` and `remainder_centavos` is 0; ₱100.50 with two equal savers gives ₱50.50/₱50 (largest saver by name first on a tie); a zero-savings participant gets no `interest_share` row and no rounding peso; `p_expected_total` equal to the fund passes and a different value raises "The figures changed. Review them and confirm again."; the sum of `share_centavos` equals the fund; the fund (`sf_fund_total`) is 0 after the distribution; a distribution made earlier (legacy, with a remainder) is left untouched; a fund of ₱0.50 with two savers gives all ₱0.50 to the larger saver and leaves the fund at ₱0; equal savers named with mixed case and accents (`'Zoe'`, `'zoe'`, `'Álvaro'`, `'Alvaro'`) receive the extra peso in `collate "C"` name order, which is the same order T005 uses

### Implementation for User Story 1

- [X] T004 [US1] Create `supabase/migrations/20261130000100_sf_whole_peso_shares.sql` with `create or replace function public.sf_distribute_interest(p_date date, p_participants uuid[], p_notes text, p_key uuid, p_expected_total bigint default null)` (identical signature, `security definer`, `set search_path = public`, still calls `require_owner()` first; do not touch grants, `create or replace` keeps them). Copy the body from `20261114000200_sf_proportional_distribution.sql` section 4 unchanged except the share calculation, which becomes one array computed once and used for both the total check and the inserts: `P = floor(available / 100)`; `S` = sum of savings; per participant `q = P × savings`, `base = q / S` (integer division, use `numeric`), `frac = q mod S`; `R = P − Σ base`; order participants with savings > 0 by `frac desc, savings desc, name collate "C" asc, id asc` and give the first `R` one extra peso (100 centavos); share = `base × 100 (+100)`; then add `available − P × 100` to the share of the participant with the largest savings (`savings desc, name collate "C" asc, id asc`). Always `collate "C"` on the name so the order matches the TypeScript mirror in T005 (spec FR-013). `total` equals `available`, so insert `remainder_centavos = 0`; keep the "There is no interest to distribute on this date." and "No ticked participant has savings." errors and the `p_expected_total` check against the new total. Keep the audit event keys. Write the file with the Write tool, not a JS `String.replace` (it turns `$$` into `$`). Add a header comment citing feature 023 and spec FR-001 to FR-006. In the same task update `supabase/tests/constraints/440_sf_proportional_distribution.sql` section "B" (lines about 94 to 101): it calls `sf_distribute_interest` with expected total 29998 and expects shares `5000/9999/14999`, remainder 2, "₱0.02 stays in the fund" and "shares plus the leftover equal the fund". Rewrite it for the new rule: with the same savings and fund of ₱299.98 the whole pesos are shared (₱299 split by the rule, pass the new expected total 29998, since leftover centavos now go to the largest saver), remainder 0, and the shares sum to 29998; keep the rest of `440` (section A, the table-constraint assertions at lines about 164 to 166 that insert rows by hand) as is. Then search `supabase/tests/rls/110_sf_distribution_rls.sql` for any call to `sf_distribute_interest` and adjust only if it asserts a centavo remainder. Run these only through the rollback wrapper after owner approval (T016)
- [X] T005 [US1] Rewrite `proportionalShares` in `lib/sinking-fund/rules.ts` to mirror T004 with `BigInt`: `ShareInput` becomes `{ id: string; name: string; savingsCentavos: number }`; return the same `{ shares, total, overall, remainder }` shape; same `P`, `base`, `frac`, tie order (`frac` desc, savings desc, `name` asc compared by plain code-unit order, that is `a < b`, never `localeCompare`, to match SQL `collate "C"` per spec FR-013, then `id` asc) and the leftover-centavo rule; savings below 0 count as 0; update the doc comment to describe feature 023. Depends on T002 for the expected behavior
- [X] T006 [P] [US1] Pass participant names to `proportionalShares` in `lib/sinking-fund/demo-data.ts` (line using `ticked.map(...)`, add `name` from the demo participants) so the demo close uses the new rule, then re-check any demo expectations (the older equal-share demo distribution at `per_participant_centavos` stays as is)
- [X] T007 [US1] In `components/sinking-fund/dialogs/distribute-dialog.tsx` pass `name: participant.participant_name` into `proportionalShares`, and show each ticked share, "Total shares" and the confirm button amount with `formatWholePesos` from `lib/money/centavos.ts` (keep `formatPesos` for savings and overall savings); the "stays in the fund" line stays but only renders when `result.remainder > 0`, which is now never for new distributions
- [X] T008 [US1] Update `tests/e2e/sinking-fund.spec.ts` (demo mode): in "Distribute shows each share by savings…" assert every `sf-share` text matches `/^₱[\d,]+(\.\d{2})?$/` and that the sum of all shares equals the number shown in `sf-total-shares`; change `shareOf` if its decimal parsing needs the new whole-peso text; confirm no "stays in the fund" text appears for the demo fund. Run `corepack pnpm test:e2e` for this spec

**Checkpoint**: Distribute previews and records whole-peso shares that sum to the fund; unit, pgTAP and e2e for US1 pass.

---

## Phase 4: User Story 2 - Whole pesos everywhere shares appear (Priority: P2)

**Goal**: History details, participant history and the Excel file show shares and totals without decimals, except a rare centavo share, and old distributions read unchanged.

**Independent Test**: Make a distribution, then open View history, its details, the participant's history and the Excel download: shares show no decimals and the shares total equals the distributed interest; an older distribution looks exactly as before.

### Tests for User Story 2

- [X] T009 [P] [US2] In `tests/unit/sinking-fund-distribution-workbook.test.ts` add cases: a whole-peso distribution (shares 3400/3300/3300, total 10000) produces share cells and the total with whole-peso display (assert the number format or text the builder uses has no decimals for those cells); a distribution containing a share of 5050 keeps centavos for that cell; a legacy distribution (share 3333, remainder 1) renders exactly as before

### Implementation for User Story 2

- [X] T010 [P] [US2] In `components/sinking-fund/dialogs/distribution-details-dialog.tsx` use `formatWholePesos` for "Distributed share" (row and totals row), "Interest fund distributed" and "Stayed in the fund"; leave "Ended total savings" on `formatPesos`
- [X] T011 [P] [US2] In `components/sinking-fund/dialogs/distribution-history-dialog.tsx` use `formatWholePesos` for the distributed total and the "stayed in the fund" amount shown in each row. Also in `components/sinking-fund/sinking-fund-shell.tsx` (the distribution summary string near line 80, "Distribution on … · ₱X shared by savings…") format `total_distributed_centavos` with `formatWholePesos`
- [X] T012 [P] [US2] In `components/sinking-fund/transaction-row.tsx` (line with "Share of …distributed on") format the distribution total with `formatWholePesos`, and also format the row's own amount (`const money = formatPesos(row.amount_centavos)` near line 15) with `formatWholePesos` when `row.type === "interest_share"` (leave every other row type on `formatPesos`); update the matching assertion in `tests/e2e/sinking-fund.spec.ts` (line 51, `/Share of ₱[\d,]+\.\d{2} distributed on /`) to accept both forms: `/Share of ₱[\d,]+(\.\d{2})? distributed on /`
- [X] T013 [US2] In `lib/sinking-fund/distribution-workbook.ts` write share cells, the shares total and the subtitle's "Distributed" and "Stayed in the fund" amounts without decimals when the value is a multiple of 100, and with centavos otherwise: use the cell style that already exists for whole amounts if the workbook writer has one, otherwise add one number format `"₱"#,##0` registered the same way as `amountCents`, and pick the style per value. Keep ended totals on the existing style. Run T009

**Checkpoint**: Pop-up, history, details, participant history and Excel all agree; legacy distributions unchanged.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T014 [P] Update the "Sharing the Interest fund and closing the year (feature 016)" section of `docs/DEVELOPMENT.md`: replace the `floor(...)` and leftover-stays-in-fund description with the feature 023 rule (whole pesos, largest-rounding-loss ties by larger savings then name, leftover centavos to the largest saver, nothing stays in the fund), and note that distributions made before feature 023 keep their centavo shares and remainder
- [X] T015 Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm test:e2e`; fix anything that fails
- [X] T016 (applied via db query + migration repair because remote has the unmerged 020 migration; 460, 440 and rls 110 re-run against the live function) Ask the owner for approval, then push the migration to `rolnet-dev` and run the full pgTAP suite through the rollback wrapper (including `460`, `440` and `110`); report results
- [ ] T017 Run the manual walkthrough in `specs/023-whole-peso-interest-shares/quickstart.md` at 360 px and desktop using the `:3000` dev server and Playwright (the hidden Browser pane does not hydrate); record outcomes in the PR description

---

## Dependencies & Execution Order

- T001 first (T007, T010 to T013 import `formatWholePesos`).
- US1: T002 and T003 can be written in parallel; T004 (SQL) and T005 (TypeScript) are independent of each other but both follow the tests; T006 and T007 depend on T005; T008 depends on T005 to T007.
- US2 depends on T001 only for code, but its manual check needs US1 done. T009 to T012 are parallel; T013 follows T009.
- Polish after both stories; T016 needs owner approval.

## Parallel Example

After T001: T002, T003, T009 together (three different test files); then T004 and T005 together; then T006, T010, T011, T012 together.

## Implementation Strategy

- **MVP**: Phase 1 plus User Story 1 (T001 to T008). That delivers the client's request: whole-peso shares with an exact total.
- **Then** User Story 2 for consistent display, then Polish. The migration is pushed to `rolnet-dev` only with owner approval.
