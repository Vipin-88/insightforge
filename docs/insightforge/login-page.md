# InsightForge Login Page

## Purpose

The Login page is the entry point for InsightForge owners. It provides a simple professional sign-in experience backed by real InsightForge authentication. Formbricks management credentials are not user credentials and are never entered or stored here.

## Page Goal

Allow an owner to sign in and reach Home with a secure session that can be restored after refresh.

## Layout Direction

- Centered authentication card
- Calm enterprise-style visual treatment
- Minimal distractions
- English copy
- Serious, structured tone
- Subtle Germany-inspired professionalism

## UI Contents

- InsightForge product name or logo
- Short supporting line
- Email field
- Password field
- `Sign In` button

## Field Rules

- Email is required and must have a valid format.
- Password is required.

## Sign-In Flow

1. Validate the form.
2. Show inline validation errors where needed.
3. Disable repeated submission and show loading state.
4. Authenticate through Supabase Auth using the configured project URL and publishable key.
5. On success, let AuthService load the authenticated user/session view and navigate to Home.
6. On failure, keep the user on Login, show a safe error, and re-enable submission.

Use `Invalid credentials. Please try again.` for an invalid email/password combination. Do not reveal whether a particular account exists.

## Session and Security Rules

- Supabase Auth owns account credentials and issues the user session.
- Edge Functions verify the Supabase user session before performing protected management operations.
- AuthService owns the current-user state, login, logout, session restoration, and unauthorized handling.
- Components do not read/write authentication data in local storage and do not call Formbricks directly.
- A protected InsightForge API `401` clears client user state and returns the user to Login. A `403` shows a permission error without automatically treating the session as expired.
- Public survey respondents do not use this owner session.
- The Formbricks management key remains only in server-side environment configuration.

Create and manage owner accounts through Supabase Auth. The frontend publishable key is safe to include in the Angular app; private service-role and Formbricks Management API keys must remain server-side.

## States to Support

- Default
- Invalid form
- Submitting
- Invalid credentials
- Service unavailable/retry
- Authenticated redirect

## Technical Notes

- Use Angular reactive forms.
- Keep authentication logic in AuthService and related data-access services.
- Route guards rely on the restored real session state.
- Do not ship predefined passwords or store passwords in the app.
- Never expose the Formbricks Management API key or Supabase service-role key to the browser.

## Navigation Flow

- App opens on Login when no valid owner session is available.
- Successful sign-in navigates to Home.
- A failed sign-in remains on Login with error feedback.
