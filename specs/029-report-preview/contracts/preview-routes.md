# Contract: Preview data from the server-built reports

Only the two reports the server already builds need a route change. The Remittances and Expenses previews reuse the JSON routes they already call (`/api/reports/[kind]`, `/api/expenses/month`); see [preview-ui.md](preview-ui.md).

## GET /api/sinking-fund/standings?month=YYYY-MM&view=json

Same guard and validation as the file request (feature 019): approved owner only; `month` must pass `isDownloadableMonth`. Without `view`, behavior is unchanged and returns the .xlsx.

**200** `application/json`, `cache-control: no-store`:

```json
{
  "fileName": "rolnet-sinking-fund-standings-2026-11.xlsx",
  "preparedAt": "2026-12-21T09:30:00.000Z",
  "sheets": [ /* SheetModel[] — exactly one: the "Standings" sheet */ ]
}
```

**Errors** (unchanged from the file request, same `jsonError` shape): 401 `UNAUTHENTICATED`, 403 `ACCOUNT_NOT_APPROVED`, 403 `FORBIDDEN` (not owner), 400 `INVALID_QUERY`, 500 `UNEXPECTED`. Any other `view` value: 400 `INVALID_QUERY` ("Choose a valid view.").

## GET /api/sinking-fund/distributions/{id}/xlsx?view=json

Same guard as the file request (feature 016): approved owner only; `id` must be a UUID; unknown id is 404 `NOT_FOUND`. Without `view`, unchanged.

**200** `application/json`, `cache-control: no-store`: same shape as above, `fileName` from `distributionFileName`, one sheet named "Distribution".

**Errors**: as the file request.

## Guarantees

- The sheets come from the same `buildStandingsSheet` / `buildDistributionSheet` call the file route makes, so `view=json` and the file differ only in whether the model is zipped.
- No write, no audit record, no new permission (FR-007, FR-011).
- Tests: for each route, the `view=json` sheets equal the sheets the file route builds for the same input; non-owners get the same status codes for both variants.
