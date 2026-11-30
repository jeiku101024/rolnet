# Feature Specification: Whole-Peso Interest Shares

**Feature Branch**: `023-whole-peso-interest-shares`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Revisit distribution of interest. Client said there should be no decimals/centavos. Shares should be rounded off for every participant, but the rounded totals of all participants must still equal the total interest saved for the year."

## Summary

When the owner distributes the Interest fund at year end (feature 016), each participant's share is currently cut to the centavo and the leftover centavos stay in the fund. The client does not want centavos in shares. After this change every participant's share is a **whole peso**, and the shares of all participants **add up exactly to the Interest fund being distributed**, so nothing is left behind. (Only if the fund itself holds centavos, the few leftover centavos go to the largest saver's share.)

This feature changes how shares are calculated and shown. It adds no new pages.

## Clarifications

### Session 2026-11-30

- Q: Does "rounded off" mean ordinary rounding of each share? → A: No. Ordinary rounding of each share can make the total a peso too high or too low. Shares are first rounded down to whole pesos, and the pesos still unassigned are handed out one peso at a time, to the participants whose exact share lost the most to rounding down. The result is whole pesos for everyone and an exact total.
- Q: Who wins when two participants lost the same amount to rounding? → A: The participant with the larger savings, then the name in alphabetical order, so the result is always the same for the same figures.
- Q: Do past distributions change? → A: No. Distributions already made keep their recorded shares; only new distributions use whole pesos.
- Q: What if the Interest fund itself holds centavos (for example after the owner edits an interest amount, ₱100.50)? → A: The whole pesos are shared by the rule above, and the leftover centavos (under ₱1.00) are added to the share of the participant with the largest savings (ties: name alphabetically), so the fund ends at exactly ₱0.00 and the shares add up to the full fund. That one share is the only one that can show centavos, and only in this rare case.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Whole-peso shares that add up exactly (Priority: P1)

The owner opens **Distribute** and sees each ticked participant's share as a whole peso (no centavos, except in the rare leftover-centavo case below). The shares add up exactly to the Interest fund being distributed, so the total paid out equals the total interest saved for the year.

**Why this priority**: The client asked for it directly and it affects real money paid out at the next year-end close.

**Independent Test**: With ₱100 in the Interest fund and three participants with equal savings, open Distribute and confirm the shares read ₱34, ₱33, and ₱33 (total ₱100, no centavos); confirm the distribution and check the ledger, history, and fund balance.

**Acceptance Scenarios**:

1. **Given** the Distribute pop-up, **When** it opens, **Then** every share is shown as a whole peso with no decimals, and the total of the shares is shown and equals the Interest fund being distributed.
2. **Given** an Interest fund of ₱100 and three participants with equal savings, **When** shares are calculated, **Then** they are ₱34, ₱33, and ₱33, which total ₱100.
3. **Given** shares whose exact amounts are not whole pesos, **When** they are calculated, **Then** each share is its exact amount rounded down to a whole peso, and the pesos still unassigned are given one each to the participants who lost the most to rounding down, until the total matches the fund.
4. **Given** two participants who lost the same amount to rounding down, **When** the last pesos are assigned, **Then** the participant with the larger savings is served first, then the one whose name comes first alphabetically.
5. **Given** the owner unticks a participant, **When** the pop-up updates, **Then** the shares of the remaining ticked participants are recalculated as whole pesos that again add up to the fund.
6. **Given** a participant with ₱0 savings, **When** shares are calculated, **Then** that participant gets ₱0 and is shown as "No savings, no share" and never receives a rounding peso.
7. **Given** a participant whose exact share is below ₱1, **When** shares are calculated, **Then** they receive ₱1 only if they are among those who lost the most to rounding down; otherwise ₱0 and no transaction is created for them.
8. **Given** the same savings and fund, **When** shares are calculated more than once (pop-up, confirmation), **Then** the result is identical each time.
9. **Given** the Interest fund holds centavos (for example ₱100.50 with two equal savers), **When** shares are calculated, **Then** the whole pesos are shared by the rule above, the leftover under ₱1.00 is added to the largest saver's share (ties by name), the shares add up to the full ₱100.50, and nothing stays in the fund.
10. **Given** savings or the fund change between opening the pop-up and confirming, **When** the owner confirms, **Then** the server recalculates; if the shares no longer match what was shown, the owner is asked to review the new figures first.

---

### User Story 2 - Whole pesos everywhere shares appear (Priority: P2)

Wherever a distribution share is displayed or exported, it reads as a whole peso: the Distribute pop-up, the participant's history, the distribution history details, and the Excel download. The totals shown in history still agree with the fund that was distributed.

**Why this priority**: Shares that are whole pesos in the pop-up but show ".00" or centavos elsewhere would look inconsistent to the client.

**Independent Test**: Make a distribution, then open View history, the distribution's details, a participant's history, and download the Excel file; confirm shares show no decimals and the share total equals the interest distributed.

**Acceptance Scenarios**:

1. **Given** a distribution made under this rule, **When** the owner opens its details, **Then** each participant's share shows as a whole peso (the rare centavo share of Story 1 scenario 9 shows its centavos), and the shares row total equals the Interest fund distributed, with "Stayed in the fund" at ₱0.
2. **Given** the participant's history, **When** a share from this distribution is listed, **Then** its amount and the distribution total in the row text show as whole pesos.
3. **Given** the Excel download of such a distribution, **When** it opens, **Then** the shares and their total are whole pesos and match the page.
4. **Given** a distribution made before this change, **When** the owner opens it, **Then** it is shown unchanged, with its original centavo shares and leftover.

---

### Edge Cases

- A single ticked participant: they receive the whole fund.
- More leftover pesos than participants cannot occur: after rounding down, fewer unassigned pesos than ticked participants with savings remain, so each gets at most ₱1 extra.
- Fund of ₱0: nothing can be shared; the pop-up says so and confirm is disabled. A fund below ₱1.00 (but above ₱0) goes entirely to the largest saver.
- Participants with equal savings and a total that cannot split evenly (₱100 across three): the extra peso goes by the tie order above, never at random.
- Fund and shares are exact to the centavo in storage; shares are whole pesos except the one share that receives leftover centavos when the fund itself has centavos (FR-006).
- Voiding a distribution restores the fund exactly as it was, with no leftover to reconcile for distributions made under this rule.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every participant share in a new distribution MUST be a whole number of pesos (no centavos), except the one share that receives leftover centavos under FR-006.
- **FR-002**: The shares of all ticked participants MUST add up exactly to the Interest fund being distributed.
- **FR-003**: Shares MUST first be the exact proportional amount (participant's savings ÷ ticked participants' savings × fund) rounded down to a whole peso; unassigned pesos MUST then be given one at a time to the participants with the largest amount lost to rounding down.
- **FR-004**: Ties in the amount lost MUST be broken by larger savings first, then by name alphabetically, so results are repeatable.
- **FR-005**: A participant with no savings MUST receive ₱0 and MUST NOT be given a rounding peso.
- **FR-006**: Any part of the fund under ₱1.00 MUST be added to the share of the participant with the largest savings (ties by name alphabetically), so the shares always add up to the full fund and nothing is left in it. Only that one share may contain centavos, and only when the fund itself has centavos.
- **FR-007**: The Distribute pop-up MUST preview the same whole-peso shares the confirmation will record, show their total, and recalculate when participants are ticked or unticked.
- **FR-008**: The confirmation MUST recalculate the shares at the time of confirming and refuse with a review prompt if they differ from those previewed.
- **FR-009**: Shares and distribution totals MUST be displayed without decimals (wherever the value is a whole peso) in the pop-up, distribution list and details, participant history rows, the page's distribution summary, and the Excel download for distributions made under this rule; a value with centavos (the FR-006 share) shows its centavos.
- **FR-013**: The tie order that decides who receives an extra peso or the leftover centavos MUST be the same in the preview and in the saved distribution, including for names that differ only by letter case or accents (names compared by plain character code, then id).
- **FR-010**: Distributions made before this change MUST remain unchanged in storage and display.
- **FR-011**: All existing distribution rules (year-end close, blocking on unpaid loans, date limits, voiding, owner-only access, audit entry) MUST continue to work unchanged.
- **FR-012**: The documented sharing rule for the Interest fund MUST be updated to describe whole-peso shares and the rounding method.

### Key Entities

- **Distribution**: One sharing of the Interest fund at a date; records the amount distributed (the whole fund for distributions under this rule), and the participants who took part.
- **Distribution participant**: A participant's savings before, whole-peso share, and ended total in one distribution.
- **Interest fund**: The shared pot of loan interest from which a distribution is paid.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of new distributions, the shares sum exactly to the Interest fund distributed (nothing stays in the fund), and every share is a whole peso unless the fund itself held centavos.
- **SC-002**: For any number of participants and any savings, no participant's share differs from their exact proportional share by ₱1 or more, except the one share that receives leftover centavos (FR-006), which stays within ₱2.
- **SC-003**: The owner sees the same shares in the pop-up, the distribution history, the participant history, and the Excel file for the same distribution.
- **SC-004**: Calculating the same distribution twice always gives identical shares.
- **SC-005**: Distributions made before this change show exactly the same figures as before.

## Assumptions

- Loan interest and savings are normally whole pesos (loan principal moves in ₱100 steps at 5%), so the fund is usually whole pesos; the largest-saver rule for leftover centavos covers the unusual case.
- "Round off" means the total-preserving method in Clarifications, not plain rounding, because the client requires totals to match.
- Only the share amounts are whole pesos; savings, loans, and other figures keep their current display.
- The owner is the only one who distributes, as today.
- Builds on feature 016 (proportional sharing and year-end close); no new pages, roles, or integrations.
