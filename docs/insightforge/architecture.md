# InsightForge Architecture

## Product Direction

InsightForge is an Angular interface built around officially documented Formbricks survey capabilities. Formbricks is the survey and response platform. InsightForge does not create a separate custom survey engine and does not require behavior that Formbricks does not support.

When an InsightForge requirement conflicts with current Formbricks documentation, the Formbricks-supported behavior wins and this documentation must be updated.

## Application Flow

| Page | Route | Purpose |
| --- | --- | --- |
| Login | `/login` | Authenticate an InsightForge owner |
| Home | `/home` | List and create surveys |
| Survey details | `/surveys/:id` | Review saved survey settings and questions |
| Survey Designer | `/surveys/:id/edit` | Edit a draft survey's name and questions |
| Publish & Share | `/surveys/:id/publish` | Activate a link survey and copy its public link |
| Preview | `/questionnaires/:id/preview` | Preview and publish the survey |
| Public Survey | `/survey/:publicId` | Open the supported Formbricks link survey or embed |
| Reports | `/questionnaires/:id/reports` | Show supported response data and results |

Simple flow:

`Login -> Home -> Survey Designer -> Publish & Share -> Public Survey -> Reports`

Creating a survey is an action on Home. Publishing is an action on Publish & Share.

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

## Target Architecture

```text
Angular InsightForge application
    -> InsightForge server-side API
        -> Formbricks Management API
        -> InsightForge owner authentication

Public Survey page
    -> Formbricks hosted link or supported embed
        -> Formbricks response collection
```

The server-side API is required because the Formbricks Management API key is secret. The key must never be included in Angular code, browser storage, public environment files, or browser requests.

## Data Ownership

- Formbricks is the source of truth for surveys and survey responses.
- InsightForge stores only application-specific information that Formbricks cannot represent and that the product actually needs.
- A questionnaire ID in an Angular route identifies the Formbricks survey to load through the InsightForge API.
- Local storage is not the source of truth for surveys, responses, publishing state, or reports.
- Local storage may be used only for non-sensitive UI preferences when needed.

## Service Responsibilities

### HttpService

`HttpService` is the shared Angular transport layer. Feature services call its typed `callApi(action, options)` method, which reads the HTTP method and URL from `UrlsService` and applies consistent transport-error handling. It contains no Formbricks credentials, UI notifications, loaders, or survey business rules.

### UrlsService

`UrlsService` is the typed registry for InsightForge API actions. Each action contains its HTTP method and URL in one place. It may build URLs from a public Angular environment API base URL when one is configured, but it never exposes the Formbricks Management API key.

### Feature Services

Auth, Survey, Preview, Public Survey, and Reports services implement page use cases. Components call feature services instead of calling `HttpClient` directly. Feature services use InsightForge domain types and do not expose raw provider credentials.

### Server-Side Formbricks Adapter

The adapter uses the documented Formbricks Management API, holds the management key, and maps supported Formbricks payloads and errors to stable InsightForge API contracts. It must not call undocumented Formbricks endpoints.

## Authentication

Formbricks API authentication is not InsightForge owner authentication. InsightForge uses Supabase Auth for owner accounts. The Supabase access token authenticates calls to Edge Functions; the Formbricks Management API key remains server-side in Supabase secrets.

Public survey respondents do not use the InsightForge owner session. Formbricks handles response collection through its supported link or embed experience.

Owner accounts are created and managed in Supabase Auth. The frontend may contain the Supabase project URL and publishable key, but never a Supabase service-role key or Formbricks Management API key.

## API and Environment Rules

- Angular contains only the public InsightForge API base URL.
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

## Migration Sequence

1. Align documentation with supported Formbricks behavior.
2. Set up the selected Formbricks deployment and a secure server-side connection.
3. Implement real InsightForge owner authentication.
4. Connect Home and Designer to supported survey-management operations.
5. Connect Preview and Publish.
6. Use the supported Formbricks public survey experience.
7. Connect Reports to documented response data.
8. Keep the runtime mock backend removed; use HTTP test doubles only in automated tests.
9. Verify the full flow end to end.

## Current Status

Documentation alignment and runtime mock-backend removal are complete. Supabase Auth client integration and the initial authenticated Formbricks Edge Function scaffold are in progress. Add the Supabase publishable key, create an Auth user, deploy the function, and add the Formbricks API key as a Supabase secret before connecting survey operations.

See [Formbricks Integration Plan](./formbricks-integration-plan.md) for the implementation order.

## Official References

- [Formbricks Surveys](https://formbricks.com/surveys)
- [Formbricks Management API overview](https://formbricks.com/integrations)
- [Formbricks Surveys pricing](https://formbricks.com/surveys/pricing)
- [Formbricks supported form question types](https://formbricks.com/open-source-form-builder)
