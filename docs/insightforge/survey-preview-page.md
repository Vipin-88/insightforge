# InsightForge Survey Preview Page

## Purpose

Preview lets the owner review the selected Formbricks survey and publish it using supported Formbricks behavior.

## Page Goal

Provide a simple review-and-publish step without creating an independent InsightForge testing lifecycle.

## Page Contents

- Survey name and available Formbricks status information
- Supported Formbricks preview
- Return to Designer action
- Publish action when allowed by Formbricks
- Public Survey action after publishing
- Reports action when response data is available

## Preview

Use the officially supported Formbricks preview experience or documented survey representation. InsightForge does not maintain a separate Preview status, test-response database, response-reset workflow, or different survey logic engine.

Preview behavior—including navigation, required validation, conditional logic, endings, and display—comes from Formbricks.

## Publish

Publish is an action on Preview, not a separate page.

1. The owner reviews the survey.
2. The owner selects `Publish`.
3. InsightForge calls its secured API.
4. The server-side adapter performs the documented Formbricks publish operation.
5. On success, the page exposes the supported public survey link or embed route.

Do not add custom activation, launch, lock, reset, close, or reopening rules unless the selected Formbricks API documents those operations.

## Error and Loading States

- Preview loading
- Preview unavailable
- Publish in progress
- Formbricks validation error
- Publish failure with retry
- Published successfully
- Unauthorized owner session

## Security and Data Rules

- The Formbricks Management API key remains server-side.
- The owner session is used only for protected InsightForge management operations.
- Public respondents never receive the owner session or management key.
- Components do not depend on the runtime mock backend, seed JSON, or local business-data storage.

## Navigation

`Designer -> Preview -> Publish -> Public Survey`

`Preview -> Reports`
