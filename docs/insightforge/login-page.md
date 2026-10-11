# InsightForge Login Page

## Purpose

The Login page is the entry point to InsightForge. It provides a simple, professional sign-in experience for a frontend-only product without introducing real backend authentication complexity.

## Page Goal

Allow the user to sign in to the application and reach the Home page with a persisted authenticated session.

## Layout Direction

- Centered authentication card
- Calm, enterprise-style visual treatment
- Minimal distractions
- English copy
- Serious, structured tone
- Subtle Germany-inspired professionalism

## UI Contents

### Auth Card

- InsightForge product name or logo
- Short supporting line
- Email field
- Password field
- Sign In button

## Field Definitions

### Email

- Required
- Must be a valid email format

### Password

- Required

## Actions

### Sign In

When the user clicks `Sign In`:

1. Validate the form
2. Show inline validation errors if needed
3. Disable the submit button
4. Show loading state
5. Perform authentication through the Auth API
6. If authentication succeeds:
   - persist the authenticated session through AuthService
   - navigate to Home
7. If authentication fails:
   - show error state
   - re-enable the button

## Validation Rules

- Email is required
- Email must match valid email format
- Password is required

## Error States

### Invalid Credentials

Show:

`Invalid credentials. Please try again.`

### Form Validation

Show inline errors for:

- missing email
- invalid email format
- missing password

## Loading State

During sign-in:

- submit button becomes disabled
- loading indicator is shown on or inside the button
- inputs may remain visible but should not allow repeated submission

## Persistence Rules

- Once signed in, the session remains available after browser refresh
- Persistence must be handled behind AuthService
- Components must not depend on Mock Backend or LocalStorage

## Technical Notes

- The page uses production-style Auth API contracts
- V1 has no production authentication provider
- Seed one default end user
- Use Angular reactive forms
- Keep business logic out of the component where possible
- Route guard behavior relies on persisted authenticated session state

## Navigation Flow

- App opens on Login
- Successful sign-in navigates to Home
- Failed sign-in remains on Login with error feedback

## States to Support

- Default
- Invalid form
- Submitting
- Authentication error
- Authenticated redirect

## Mock Session Rules

- Mock login accepts only the predefined demo credential.
- Name: `Vipin KS`
- Email: `vipin.ks@insightforge.demo`
- Password: `InsightForge@2026`
- A successful login returns an `apiToken` and a header token.
- Login sends neither token.
- Every secured workspace API request sends `apiToken` in the payload and the header token in the `Authorization` header. Public Live Survey APIs send neither token and do not require owner login.
- The secured workspace API uses the tokens to identify the signed-in user.
- AuthService persists the user summary, demo tokens, and storage version through `session-storage.service.ts` in encrypted `masterData`. The separate encrypted `mockBackend` entry owns mock users, session-validation records, and business data.
- Use native Web Crypto AES-GCM as specified in Architecture. Browser encryption is a demo persistence measure, not production authentication security.
- V1 mock owner sessions have no time-based expiry. Persist login across refresh and browser reopening by restoring local authentication data. No frontend expiry timers, warnings, activity tracking, or automatic session refresh requests. Backend responses determine token validity.
- Explicit logout invalidates the mock owner session, clears `masterData` and owner in-memory state, and synchronizes sign-out across workspace tabs. A protected API 401 also clears authentication and redirects to Login with the backend message. A 403 displays the permission error without logging out. Keep mock projects, surveys, and responses. Login credential failures and public respondent errors do not trigger this protected-request redirect. Public respondent attempts remain independent.
- Restore the saved authentication data and check its structure locally before redirecting a returning visitor to Home. Do not make a startup session-validation request; protected API requests validate tokens on the backend.
