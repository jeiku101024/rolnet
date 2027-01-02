# Feature Specification: Super Admin Account Creation

**Feature Branch**: `035-super-admin-accounts`

**Created**: 2027-01-02

**Status**: Draft

**Input**: User description: "There will be a super admin account for the system so that whenever this specific credential is used to login and not in supabase, it allows addition/creation of owner and staff accounts. the new staff accounts page has a form for adding owner and staff accounts"

## Clarifications

### Session 2027-01-02

- Q: Where do the super admin username and password live? → A: Private system settings only (username and a stored password hash); no database record for the super admin.
- Q: Must the super admin username be an email address? → A: No. The login screen accepts a plain username as well as an email. The super admin username is `jefmaejakerolnet`; the password is set only in the private settings and is never written into the spec or any committed file.
- Q: Must a new account confirm its email before first sign-in? → A: No. Accounts created by the super admin are treated as confirmed and can sign in immediately.
- Q: How long does the super admin session last? → A: Originally "same as ordinary logins". Revised during analysis: ordinary sessions have no timer to copy, so the super admin session lasts a fixed 7 days from sign-in.
- Q: What is the minimum password for a new account? → A: At least 8 characters, no other rules.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Super admin signs in with the reserved credential (Priority: P1)

The system has one reserved super admin credential. It is not an ordinary owner or staff account and is not created, listed, or edited anywhere in the app's normal account records. When someone enters exactly this credential on the normal login screen, they are signed in as the super admin and land on the Staff accounts page. The super admin exists only to set up and manage who can use the fleet ledger; it does not see or change fleet data such as units, remittances, expenses, or documents.

**Why this priority**: Nothing else in this feature is reachable without it. It is also the only safe way to bootstrap the first owner without opening the registration screen to strangers.

**Independent Test**: Enter the reserved credential on the login screen and confirm it opens the Staff accounts page, then enter a wrong password for the same username and confirm access is refused.

**Acceptance Scenarios**:

1. **Given** the login screen, **When** the reserved super admin credential is entered correctly, **Then** the person is signed in as super admin and shown the Staff accounts page.
2. **Given** the login screen, **When** the super admin username is entered with a wrong password, **Then** sign-in is refused with the same generic "invalid credentials" message used for any failed login, and nothing reveals that the username is special.
3. **Given** a signed-in super admin, **When** they try to open any fleet page (dashboard, units, remittances, expenses, documents, reports, audit), **Then** access is denied and they are returned to Staff accounts.
4. **Given** an ordinary owner or staff account, **When** it signs in, **Then** it behaves exactly as today and never gains super admin abilities.

---

### User Story 2 - Create an owner or staff account from a form (Priority: P1)

On the Staff accounts page, the super admin sees a form for adding a new account. The form asks for the person's name, a login identifier (the same kind used to sign in today), an initial password, and the role: Owner or Staff. Submitting creates the account, already active and able to sign in immediately, with no approval step. The new account appears in the Staff accounts list with the chosen role.

**Why this priority**: This is the core ask: the super admin can add owners and staff without anyone registering themselves.

**Independent Test**: As super admin, submit the form once as Owner and once as Staff, then sign in with each new account and confirm the Owner reaches owner features and the Staff member reaches staff features.

**Acceptance Scenarios**:

1. **Given** the super admin on Staff accounts, **When** they fill in name, login identifier, password, and role Owner and submit, **Then** a new active owner account exists and appears in the list, and that person can sign in right away.
2. **Given** the same form, **When** the role Staff is chosen and the form is submitted, **Then** a new active staff account exists with staff-level access only.
3. **Given** a login identifier that already belongs to another account, **When** the form is submitted, **Then** nothing is created and the form says the identifier is already in use.
4. **Given** a missing name, an invalid identifier, or a password shorter than 8 characters, **When** the form is submitted, **Then** nothing is created and each problem is shown next to its field, with the other entries kept.
5. **Given** a 360 px wide phone screen, **When** the super admin uses the form, **Then** every field and the submit button are fully visible and usable.

---

### User Story 3 - See who has accounts and what happened (Priority: P2)

The Staff accounts page lists all owner and staff accounts with name, role, and status, so the super admin can confirm what they created. Every account created through the form is recorded in the audit history as created by the super admin, with the new person, the role, and the time.

**Why this priority**: It lets the super admin verify their work and gives the owner a trail of who was added, but accounts can be created without it.

**Independent Test**: Create an account, confirm it shows in the list with the right role and status, then confirm an audit entry names the super admin as the creator.

**Acceptance Scenarios**:

1. **Given** existing owner and staff accounts, **When** the super admin opens Staff accounts, **Then** each is listed with name, role, and status.
2. **Given** a just-created account, **When** the audit history is viewed by an owner, **Then** there is an entry showing the super admin created that account with its role.

---

### User Story 4 - Owners keep approving self-registrations (Priority: P3)

The existing Staff accounts behavior for owners is unchanged: a person who registers on their own appears as pending, and an owner can approve, reject, or deactivate them. The new creation form is shown only to the super admin, never to owners or staff.

**Why this priority**: It protects existing behavior and keeps the new power limited to the super admin.

**Independent Test**: Sign in as an owner and confirm the page shows the pending list and actions as before, with no creation form; register a new person and confirm they still arrive as pending.

**Acceptance Scenarios**:

1. **Given** a signed-in owner, **When** they open Staff accounts, **Then** they see the pending, approve, reject, and deactivate controls as before and no account-creation form.
2. **Given** a signed-in staff member, **When** they try to open Staff accounts, **Then** access is denied as today.
3. **Given** a person registering from the public registration screen, **When** they submit, **Then** they are still created as pending and need an owner's approval.

---

### Edge Cases

- A non-super-admin tries to reach the creation form or submit it directly: the request is refused and nothing is created.
- The super admin submits the form twice quickly: only one account is created.
- The reserved credential has not been configured in the environment: super admin login is simply unavailable and all other logins work normally.
- Repeated wrong super admin passwords: attempts are throttled like other failed logins so the credential cannot be guessed by brute force.
- The super admin signs out or the session expires (the session lasts 7 days from sign-in): the Staff accounts page and form are no longer reachable until they sign in again.
- An owner tries to log in using the super admin username with their own password: treated as a normal failed login.
- The new account's initial password is shown nowhere after creation, including the list and the audit history.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST support exactly one reserved super admin credential that lives only in private system settings (username and a stored password hash, never the plain password), has no database record, and cannot be created, changed, listed, or removed through any screen. Changing it is a deployment-time action.
- **FR-002**: The login screen's identifier field MUST accept either an email address or a plain username. Entering the reserved credential (username `jefmaejakerolnet`) there MUST sign the person in as super admin and open the Staff accounts page. Ordinary accounts keep signing in with their email.
- **FR-003**: A wrong password for the reserved username MUST produce the same generic failure message as any other failed login and MUST NOT reveal that the username is reserved. Any identifier that is neither a valid email nor the reserved username MUST get that same message, so trying different usernames shows no difference.
- **FR-004**: The super admin session MUST be limited to account management; every fleet data page and action MUST refuse it.
- **FR-005**: The Staff accounts page MUST show an "Add account" form to the super admin only.
- **FR-006**: The form MUST collect full name, login identifier, initial password, and role (Owner or Staff), and MUST validate each field with a clear message beside it. The initial password MUST be at least 8 characters, with no other composition rules.
- **FR-007**: Submitting a valid form MUST create one active account with the chosen role that can sign in immediately without approval or email confirmation.
- **FR-008**: The system MUST refuse a login identifier that already exists and create nothing in that case.
- **FR-009**: The system MUST refuse creation requests from anyone who is not the signed-in super admin, including direct requests that bypass the page.
- **FR-010**: Repeated submissions of the same form MUST NOT create duplicate accounts.
- **FR-011**: The Staff accounts page MUST list all owner and staff accounts with name, role, and status for the super admin.
- **FR-012**: Every account created through the form MUST be recorded in audit history with the super admin as actor, the new account, its role, and the time; passwords MUST never be recorded or displayed after entry.
- **FR-013**: Owners MUST keep the existing approve, reject, and deactivate controls and MUST NOT see the creation form; staff MUST remain unable to open Staff accounts.
- **FR-014**: Public self-registration MUST continue to create pending accounts that require owner approval.
- **FR-015**: Failed super admin logins MUST be rate limited in the same way as other failed logins.
- **FR-016**: The Add account form and the list MUST work at a 360 px viewport.

### Key Entities

- **Super admin**: A single reserved identity defined outside the normal account records. It has no fleet data access and exists only to create and review owner and staff accounts.
- **Owner account**: A person who runs the fleet ledger with full access, including approving staff and viewing audit history.
- **Staff account**: A person with day-to-day access to the ledger but not owner-only functions.
- **Account creation record**: An audit entry showing the super admin created an account, for whom, with which role, and when.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The super admin can create a new owner or staff account in under 1 minute from signing in, and the new person can sign in immediately afterward.
- **SC-002**: 100% of creation attempts by anyone other than the signed-in super admin are refused and create no account.
- **SC-003**: 100% of super admin attempts to open fleet data pages are denied.
- **SC-004**: Every account created through the form has a matching audit entry naming the super admin, with no password present in any record.
- **SC-005**: Existing owner and staff sign-in, registration, and approval flows behave as before, with no regressions in their current tests.
- **SC-006**: The Add account form is completable on a 360 px wide phone screen without horizontal scrolling.

## Assumptions

- "Not in Supabase" means the super admin has no user record at all; the credential is supplied through private system configuration and audit entries identify the actor as "Super admin" by label rather than by a user record.
- The super admin uses the existing login screen; no separate login address is introduced.
- The login identifier for new accounts is an email address, as for sign-in today; only the reserved super admin username may be a plain username.
- The super admin password is a deployment secret kept only in private settings; the spec and repository never contain it, and the settings template lists only a placeholder.
- Only creation is in scope for the super admin. Deactivating, deleting, resetting passwords, or changing roles of existing accounts remains out of scope, and owners keep their current deactivate control.
- The super admin sets the initial password and shares it with the person out of band; forcing a password change at first sign-in is out of scope.
- Self-registration stays enabled as is.
- One super admin credential is enough; multiple super admins and rotating the credential from inside the app are out of scope.
