# Data Model: Sign-in and Registration Form Feedback

No database change. No tables, columns, migrations, or RLS are added or altered.

## Transient form state (in memory only, per submit)

**Sign-in form state**

| Field | Meaning | Rules |
|---|---|---|
| `code` | Failure code (`AUTH_FAILED`, `INVALID_INPUT`, `pending`, `rejected`, `deactivated`) | Maps to existing message text via `loginErrorMessage`; absent on first render |
| `email` | Email the user typed | Echoed back only on failure; never in the URL |

The password is never part of this state.

**Registration form state**

| Field | Meaning | Rules |
|---|---|---|
| `code` | Failure code (`REGISTRATION_FAILED`, `INVALID_INPUT`) | Maps to the existing registration message |
| `displayName` | Name the user typed | Echoed back only on failure |
| `email` | Email the user typed | Echoed back only on failure |

**Lifecycle**: created by a failed submit, replaced by the next submit, discarded on reload, navigation, or success (success redirects).
