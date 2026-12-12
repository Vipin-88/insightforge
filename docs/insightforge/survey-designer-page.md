# InsightForge Survey Designer

## Purpose

Survey Designer edits a Formbricks survey through the supported InsightForge API. It exposes only survey fields, question types, settings, and conditional logic supported by the current Formbricks plan and API version.

## Page Goal

Allow the owner to build and save a survey without creating an alternative survey format that Formbricks cannot represent.

## Supported Content

Formbricks currently advertises question types including:

- Open Text
- Single Select
- Multi Select
- Rating
- Net Promoter Score
- Matrix
- Ranking
- Picture Selection
- Date
- Address
- Contact Card
- Consent
- File Upload
- Call to Action
- Schedule a Meeting

The exact set shown by InsightForge must come from the supported Formbricks contract for the selected deployment. InsightForge does not maintain a conflicting fixed list.

## Conditional Logic

Formbricks-supported conditional logic may be configured through Designer. The available operators, destinations, and ending behavior must match the current Formbricks schema. Do not implement a separate custom `If`, `Skip If`, or `Terminate` language when it differs from Formbricks.

## Designer Actions

- Load the selected Formbricks survey.
- For draft surveys, edit the name and question text, change whether a question is required, add open-text questions, remove questions, reorder questions, and save through the secured API.
- Show non-draft surveys in read-only mode because Formbricks can lock question changes after a survey leaves draft.
- Preserve other fields on existing questions when saving these edits.

This first editor version adds open-text questions only. Other existing question types are shown but cannot be changed to a different type here. Conditional logic, preview, publishing, and other question types remain later work.

Actions such as copying, bulk editing, fixed survey sections, custom question IDs, fixed minimum/maximum question counts, or custom revision behavior are out of scope unless officially supported and intentionally added later.

## Data Rules

- The Formbricks survey model is the integration source of truth.
- Angular may use typed view models, but saved fields must map directly to supported Formbricks fields.
- The server-side adapter performs provider mapping and holds the Management API key.
- Components do not use the runtime mock backend, seed JSON, or local storage for survey persistence.
- Do not call undocumented Formbricks endpoints.

## Page States

- Loading
- Ready
- Unsaved changes
- Saving
- Saved
- Formbricks validation error
- Network/API error with retry
- Unauthorized

## Navigation

`Home -> Survey Designer -> Publish & Share`

## Official Reference

See [Formbricks supported form question types](https://formbricks.com/open-source-form-builder). Reconfirm the exact API schema during implementation.
