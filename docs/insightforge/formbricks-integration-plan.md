# Formbricks Integration Plan

## Rule

Implement only capabilities documented and supported by Formbricks for the selected plan and deployment. Formbricks behavior is the source of truth; InsightForge will not reproduce unsupported behavior with a separate survey engine.

## Final Application Flow

1. The owner signs in to InsightForge.
2. Home lists existing Formbricks surveys through the secured InsightForge API.
3. The owner creates or opens a survey.
4. Designer edits only supported Formbricks survey fields, questions, and logic.
5. Preview shows the supported preview and provides Publish.
6. Public Survey opens the Formbricks hosted link or supported embed.
7. Reports loads documented Formbricks response data.

## Step 1: Documentation Alignment

- Keep six main pages.
- Treat Create Survey as a Home action.
- Treat Publish as a Preview action.
- Remove custom question limits, fixed survey sections, custom test-response storage, custom response navigation rules, custom lifecycle rules, and mock token rules unless current Formbricks documentation supports them.
- Use Formbricks terminology where it affects behavior.

## Step 2: Formbricks Setup

1. Choose Formbricks Cloud or self-hosted.
2. Create the workspace/environment.
3. Create a Management API key with only the required workspace access.
4. Store the key only in server-side environment configuration.
5. Confirm the current Management API schema from the official reference for that deployment.
6. Create one temporary survey and response to verify the connection.

## Step 3: Real Owner Authentication

Choose and implement InsightForge authentication separately from Formbricks. Use a secure server-side session. Remove mock credentials only after real login and logout work.

## Step 4: Survey Management

Connect Home and Designer to documented Formbricks survey operations. Only expose question types, settings, and conditional logic that the API version supports.

## Step 5: Preview and Publishing

Use the supported Formbricks preview and publish behavior. Do not create an independent Preview status, test-response database, or reset workflow unless Formbricks documents it.

## Step 6: Public Survey

Use a Formbricks-hosted link survey or officially supported embed. The InsightForge `/survey/:publicId` route may open, redirect to, or contain that supported experience. It does not implement a separate response engine.

## Step 7: Reports

Retrieve responses through the documented Management API and display only data and statuses returned by Formbricks. Advanced analytics outside documented response data are not part of the initial scope.

## Step 8: Remove Mock Runtime (Completed)

The runtime mock backend has been removed:

- `MockBackendService` and mock seed data are removed;
- `USE_MOCK_BACKEND` and runtime mock/real branching are removed;
- mock credentials, mock tokens, and mock persistence are removed;
- normal HTTP mocks remain only inside automated unit tests.

## Definition of Done

- The six-page flow works with real shared Formbricks data.
- No Formbricks management credential reaches the browser.
- Survey creation, editing, publishing, participation, and reporting use supported Formbricks behavior.
- No runtime feature depends on the mock backend or local business-data storage.
- Documentation matches the implementation.

## Official References

- [Formbricks Surveys](https://formbricks.com/surveys)
- [Formbricks integrations and Management API](https://formbricks.com/integrations)
- [Formbricks Surveys pricing](https://formbricks.com/surveys/pricing)
- [Formbricks question types](https://formbricks.com/open-source-form-builder)

Formbricks documentation and plan limits can change. Confirm them again during implementation.
