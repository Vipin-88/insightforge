# InsightForge Architecture

## Product Direction

InsightForge is an Angular interface built around officially documented Formbricks survey capabilities. Formbricks is the survey and response platform. InsightForge does not create a separate custom survey engine and does not require behavior that Formbricks does not support.

When an InsightForge requirement conflicts with current Formbricks documentation, the Formbricks-supported behavior wins and this documentation must be updated.

## Application Flow

| Page | Route | Purpose |
| --- | --- | --- |
| Login | `/login` | Authenticate an InsightForge owner |
| Home | `/home` | List and create surveys |
| My Profile | `/profile` | Manage personal details and password |
| Survey Designer | `/surveys/:id/edit` | Edit draft questions or review published questions |
| Publish & Share | `/surveys/:id/publish` | Activate a link survey and share its public URL |
| Reports | `/surveys/:id/reports` | Review results and individual responses |

Home handles survey creation, renaming and deletion. Opening a survey takes you directly to Survey Designer. The older `/surveys/:id` URL redirects to the editor. Respondents use the public link hosted by Formbricks.

## Where to find the code

Start with `src/app/app.routes.ts` to find the component for a URL. Each route loads its page on demand. Keep a page's template, styles, tests and local helpers together.

```text
src/app/
  pages/
    login/
    profile/
    home/                 Survey table, search filter and survey dialogs
    survey-designer/      Designer state, question forms and validation
      question-editor/
      question-options/
      question-preview/
    survey-publish/
    survey-reports/       Report calculations and display
  auth/                   Session service, route guards and NgRx auth state
  surveys/                Survey API, types, draft defaults and question helpers
  shared/                 Main header and survey layout
  services/               Supabase client, loader, toasts and HTTP utilities
```

For example, to change a new survey's first question, edit `surveys/survey-draft.ts`. To change how a question appears in reports, edit `pages/survey-reports/report.model.ts`. The designer and reports both read question labels through `surveys/question-content.ts`.

## Formbricks-Supported Scope

InsightForge may expose capabilities that are documented for the selected Formbricks plan and deployment, including:

- link-based and in-product surveys;
- documented Formbricks question types;
- conditional logic;
- hidden fields;
- partial responses and recall information;
- survey publishing and sharing;
- response retrieval through the documented Management API;
- Formbricks-hosted or officially supported embedded survey delivery.

Do not invent custom response behavior, private endpoints, unsupported question rules, or alternative survey lifecycle rules.

## Request flow

Angular uses Supabase Auth for sign-in and account updates. SurveyService calls the authenticated Supabase Edge Function named `Formbricks`. The function in `supabase/functions/formbricks/index.ts` verifies the session and adds the management key when calling Formbricks.

## Data Ownership

- Formbricks is the source of truth for surveys and survey responses.
- InsightForge stores only application-specific information that Formbricks cannot represent and that the product actually needs.
- A questionnaire ID in an Angular route identifies the Formbricks survey to load through the InsightForge API.
- Local storage is not the source of truth for surveys, responses, publishing state, or reports.
- Local storage may be used only for non-sensitive UI preferences when needed.

## Service Responsibilities

### Angular services

- `AuthService` restores the session and updates the signed-in user in NgRx.
- `SurveyService` handles survey operations, response pagination and Edge Function errors.
- `SupabaseService` provides the shared Supabase client. Its fetch wrapper and the Angular HTTP interceptor both use `LoaderService`.
- `HttpService` and `UrlsService` are legacy HTTP utilities. The current login and survey flows use the Supabase client directly through their services.

### Server-Side Formbricks Adapter

The adapter uses the documented Formbricks Management API, holds the management key, and maps supported Formbricks payloads and errors to stable InsightForge API contracts. It must not call undocumented Formbricks endpoints.

## Authentication

Formbricks API authentication is not InsightForge owner authentication. InsightForge uses Supabase Auth for owner accounts. The Supabase access token authenticates calls to Edge Functions; the Formbricks Management API key remains server-side in Supabase secrets.

Public survey respondents do not use the InsightForge owner session. Formbricks handles response collection through its supported link or embed experience.

Owner accounts are created and managed in Supabase Auth. The frontend may contain the Supabase project URL and publishable key, but never a Supabase service-role key or Formbricks Management API key.

## API and Environment Rules

- Angular stores the public Supabase project URL and publishable key.
- Formbricks host, workspace/environment identifiers when sensitive, and management keys remain server-side.
- Use the HTTP method defined by the InsightForge server contract; the application is not POST-only.
- Follow the current Formbricks API schema instead of preserving the old mock `{ header, response }` envelope.
- Recheck official Formbricks documentation when implementing or upgrading the integration.

## Styling and Theme Rules

- Use Tailwind utility classes as the default styling approach, starting with Tailwind's predefined spacing, sizing, typography, radius, shadow, and breakpoint scales.
- Use arbitrary values only when a design requirement is genuinely specific and no predefined utility represents it well.
- Keep semantic theme colors in `src/styles.css` as the single source of truth. Tailwind theme utilities and unavoidable custom CSS must use those same variables.
- Do not hardcode theme colors in component templates or component styles.
- Put genuinely repeated custom patterns in `src/styles.css`. Do not create a shared class for a one-off value. Add component CSS only when the styling is component-specific and cannot be expressed reasonably with Tailwind utilities.
- A future theme switcher should change the semantic CSS variables, for example under a `data-theme` selector, so both Tailwind-styled elements and third-party overrides update together.

## Response Limit

The Formbricks Hobby plan currently advertises 250 responses per month. Formbricks defines one completed or partial answer to a survey as a response. The number of questions inside that response does not create separate response records for plan counting. Recheck current pricing before release.

## Official References

- [Formbricks Surveys](https://formbricks.com/surveys)
- [Formbricks Management API overview](https://formbricks.com/integrations)
- [Formbricks Surveys pricing](https://formbricks.com/surveys/pricing)
- [Formbricks supported form question types](https://formbricks.com/open-source-form-builder)
