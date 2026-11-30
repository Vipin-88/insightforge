# InsightForge Architecture and Delivery Plan

## Goal

InsightForge is an Angular survey-design and reporting application backed by real shared services. Formbricks is the planned survey platform for questionnaire storage, publishing, response collection, and response retrieval. The existing browser-local mock backend is temporary migration code, not the target architecture.

The first implementation milestone is a compatibility proof of concept. Required Formbricks operations must be verified before working mock behavior is removed.

## V1 Pages and Routes

| Page | Route | Responsibility |
| --- | --- | --- |
| Login | `/login` | Authenticate an InsightForge owner |
| Home | `/dashboard` | List and manage questionnaire projects |
| Questionnaire Designer | `/questionnaires/:id/edit` | Create and edit questionnaire content |
| Survey Preview | `/questionnaires/:id/preview` | Test the respondent flow and publish |
| Public Survey | `/survey/:publicId` | Allow a respondent to complete a published survey |
| Reports | `/questionnaires/:id/reports` | Display results from eligible responses |

Publishing is an action on Survey Preview, not a separate page. A route ID identifies which questionnaire to load; local storage must not be the source of truth for questionnaire data.

## Target Architecture

```text
Angular application
    -> InsightForge API / secure server-side proxy
        -> Formbricks Management API
        -> InsightForge authentication
        -> optional InsightForge metadata storage

Public survey route
    -> supported public response integration
        -> Formbricks responses
```

The secure server-side layer can be small, but it is required because a Formbricks management API key is secret. It must never be included in Angular source, browser storage, browser network headers, or a public environment file.

## Data Ownership

- Formbricks is the planned source of truth for surveys, published configuration, and responses.
- InsightForge owns its page experience, designer domain model, validation, report presentation, and application permissions.
- Each InsightForge questionnaire project maps to one Formbricks survey and stores the provider survey ID.
- InsightForge-only fields require a small application database or supported provider metadata. Decide this after the compatibility proof of concept.
- URLs contain identifiers, not questionnaire data. Refreshing a deep link reloads data from the API.
- Local storage is allowed only for non-sensitive preferences or optional recoverable draft UI state. It is not authoritative business storage and must not hold management keys or long-lived authentication secrets.

## Service Responsibilities

### HttpService

`HttpService` is the low-level Angular transport wrapper. It exposes the HTTP methods the application needs (`GET`, `POST`, `PUT`, `PATCH`, and `DELETE`), returns typed Observables, and normalizes transport-level errors. It does not contain questionnaire business rules or a Formbricks secret.

### UrlsService

`UrlsService` builds InsightForge API URLs from the Angular environment base URL. Components and feature services do not repeat URL strings. Angular calls our server-side API; it does not build authenticated Formbricks management URLs directly.

### Feature Services

Auth, Questionnaire, Preview, Public Survey, and Reports services express use cases. They select the URL and HTTP method, map API data to the InsightForge domain model, and apply feature rules. Components call feature services instead of calling `HttpClient` or `HttpService` directly.

### Server-Side Formbricks Adapter

The adapter owns the Formbricks base URL and management key, calls the supported Formbricks API, maps provider payloads and errors to stable InsightForge contracts, and keeps provider details out of Angular. Exact endpoints and payloads must come from the current official API documentation during implementation; they are not guessed here.

## Authentication

Formbricks management authentication does not authenticate InsightForge owners. Owner authentication is separate and must be chosen before mock login is removed.

The target is a real authentication provider or server-side implementation using a secure, HttpOnly, SameSite cookie. Angular receives only the current user/session view it needs. No predefined user, mock token, or Formbricks management key belongs in the browser.

Public respondents do not use the owner session. Public response endpoints expose only the operations needed to view and answer a published survey.

## API Rules

- Use the HTTP verb that represents the operation; the application is not POST-only.
- Use typed feature contracts at the Angular boundary.
- Do not force provider responses into the old mock `{ header, response }` envelope.
- Convert Formbricks payloads and errors at the server adapter boundary.
- Use provider IDs for synchronization and stable InsightForge IDs where UI/report logic needs identity independent of labels.
- Make publish, completion, and retry-sensitive writes duplicate-safe where supported.

## Survey Lifecycle

InsightForge keeps the user-facing states `Draft`, `Preview`, `Live`, and `Closed`. Their exact mapping to Formbricks state must be verified in the proof of concept.

- Draft: editable and not accepting public responses.
- Preview: editable and testable without polluting live reports.
- Live: published and accepting responses.
- Closed: no longer accepting responses; reports remain readable.

Preview submissions must not consume live quota or appear in live reports. If Formbricks does not provide suitable preview isolation, InsightForge will use ephemeral test state instead of creating provider responses.

## Public Survey Compatibility Gate

The desired route is `/survey/:publicId` with the InsightForge respondent UI. Before building it, verify that supported Formbricks APIs or SDKs can safely:

1. load a published survey without exposing a management key;
2. create and resume a respondent attempt;
3. save partial answers when required;
4. complete a response exactly once;
5. support required questions and branching;
6. reject writes to closed surveys.

If the supported integration cannot power the custom runtime, V1 will use the Formbricks hosted survey or supported embed/SDK. InsightForge will not depend on undocumented private endpoints.

## Reports

Reports obtain response data through the secured InsightForge API. The server adapter retrieves and paginates Formbricks responses, and a reporting mapper converts them to the stable model used by aggregation. Components do not know Formbricks response shapes.

Only eligible completed responses appear in final reports. Treatment of partial, abandoned, and terminated responses must be validated against Formbricks response status fields during the proof of concept.

## Free-Plan Constraint

The current planning assumption is the Formbricks Hobby allowance of 250 responses per month, not 250 API requests. One response can contain many answers. Partial responses may also count under provider billing rules, so current pricing and usage rules must be rechecked before release.

## Migration Order

1. Update and agree on documentation.
2. Build a disposable Formbricks compatibility proof of concept.
3. Choose InsightForge owner authentication and the server-side runtime.
4. Define stable InsightForge API contracts and the Formbricks adapter.
5. Replace mock-backed behavior one feature at a time: authentication, questionnaire list/create, designer, preview/publish, public survey, then reports.
6. Verify each replacement with real Formbricks data and error cases.
7. Remove `MockBackendService`, mock storage, seed data, and `USE_MOCK_BACKEND` only after no feature depends on them.
8. Run unit, integration, and end-to-end tests for the complete flow.

Removing mock code is deliberately late so the application remains runnable during migration.

## Proof-of-Concept Acceptance Criteria

Using supported Formbricks interfaces, demonstrate:

- survey create, list, retrieve, update, and retire operations;
- every V1 question type and required validation;
- stable question/option identity after edits and reordering;
- conditional display, skip, and termination, or an agreed V1 reduction;
- publish and close behavior;
- a safe public respondent flow;
- completed and partial response behavior, including quota impact;
- paginated response retrieval and every planned report;
- authentication, authorization, validation, rate-limit, and downtime handling;
- compatibility with the selected Formbricks deployment and plan.

A failed criterion becomes an explicit product decision: adapt the feature, add minimal application-owned storage/logic, use a supported Formbricks UI, or choose a different backend. It must not be hidden by mock-only behavior.

## Environment Configuration

Angular environment configuration contains only the public InsightForge API base URL and other non-secret client configuration. The Formbricks URL, workspace/environment identifiers when sensitive, and management credentials are server-side environment variables.

## Current Status

This is the approved direction, not completed implementation. The current code still contains mock-backend behavior. No production code is removed during this documentation milestone.

See [Formbricks Integration Plan](./formbricks-integration-plan.md) for the execution checklist and decision gates.
