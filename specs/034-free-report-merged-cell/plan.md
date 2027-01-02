# Implementation Plan: Free day merged cell in reports

**Branch**: `034-free-report-merged-cell` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

## Summary

On the Monthly and Weekly unit sheets (and their in-app preview), a Free day renders as Date, Driver, then one
merged cell across Rental / Deposit / Allowance reading "FREE", centered on a light gray fill. Free is detected
from `rentalCentavos === 0` (only Free rows can have a zero rental, enforced by `remittances_free_due_check`
from feature 031), so there is no schema, query or type change. Totals are unchanged because Free adds 0.

## Technical Context

**Language/Version**: TypeScript 5, Next.js 16 (Cloudflare Workers via vinext)
**Primary Dependencies**: none new; custom dependency-free XLSX writer (`lib/reports/xlsx.ts`)
**Storage**: N/A (no migration, no RLS change)
**Testing**: Vitest (`tests/unit/report-layout.test.ts`, `report-golden.test.ts`, preview tests)
**Target Platform**: Excel/LibreOffice/Sheets file plus mobile-first in-app preview (360 px)
**Project Type**: web app (single Next.js monolith)
**Performance Goals**: unchanged; one extra merge ref per Free day
**Constraints**: reports with no Free days byte-identical to today (FR-008); one A4 page, Narrow margins; workbook opens with no repair prompt
**Scale/Scope**: at most 31 merges per monthly sheet

## Constitution Check

| Principle | Status |
|---|---|
| Free tier / monolith | Pass: no new service or dependency |
| Centavos | Pass: amounts untouched; "FREE" is text, totals still sum centavos-derived pesos |
| Soft delete / audit | Pass: read-only reporting change |
| Mobile-first | Pass: preview merged cell uses existing colSpan at 360 px |
| Documents | N/A |

Re-check after design: still pass (no schema, no dependency, design tokens used in preview).

## Project Structure

```text
specs/034-free-report-merged-cell/
├── plan.md  research.md  data-model.md  quickstart.md
└── contracts/workbook-layout.md
```

Source changes:

```text
lib/reports/report-layout.ts      # dailyBlock: Free row + merge refs; pass merges to dailySheet
lib/reports/xlsx.ts               # new style `freeMerged` (gray fill, centered, bold dark text)
lib/reports/sheet-preview.ts      # support centered align + "free" tone for the merged cell
components/reports/report-preview.tsx  # gray token styling for the free cell
tests/unit/report-layout.test.ts  # new cases
tests/unit/report-golden.test.ts  # change sample zero-rental row only; fixture NOT regenerated
DESIGN.md, docs/DEVELOPMENT.md    # document the Free report cell
```

## Complexity Tracking

No violations.
