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
- Every later secured API request sends `apiToken` in the payload and the header token in the `Authorization` header.
- The API uses the tokens to identify the signed-in user.
