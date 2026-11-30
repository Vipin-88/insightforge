# InsightForge Reports Page

## Purpose

Reports displays response information available through the documented Formbricks response API for the selected survey.

## Page Goal

Let the owner review real Formbricks response data without creating unsupported analytics or response-status rules.

## Supported Content

Depending on the current Formbricks API response, the page may show:

- total response information;
- completed and partial status when provided;
- submitted answer data;
- response creation/update time;
- hidden fields, variables, or metadata when provided and appropriate;
- basic summaries derived directly from documented response fields.

Advanced crosstabs, AI analysis, custom response eligibility rules, custom text analysis, and provider-independent report revision logic are outside the initial scope.

## Data Flow

1. Angular requests report data from the secured InsightForge API.
2. The server-side Formbricks adapter retrieves responses through the documented Management API.
3. The adapter maps Formbricks response data to a typed InsightForge report contract.
4. Reports renders the returned data.

The page must support pagination when the Formbricks response API returns paginated data.

## Page States

- Loading
- No responses
- Responses available
- API/network error with retry
- Unauthorized owner session

## Rules

- Formbricks is the source of truth for response status and answer data.
- Do not silently exclude partial responses unless the UI is intentionally filtering by a documented Formbricks status.
- The Formbricks Management API key remains server-side.
- Components do not consume raw provider credentials or depend on the runtime mock backend, seed JSON, or local storage.
- Add charts or exports only when they use documented response data and are approved as a separate UI enhancement.

## Navigation

`Home or Preview -> Reports`

## Official Reference

The Formbricks Management API reads responses. Confirm the exact response and pagination schema from the official API reference used by the selected deployment.
