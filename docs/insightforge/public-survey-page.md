# InsightForge Public Survey Page

## Purpose

The Public Survey page gives respondents access to the published survey through a Formbricks-supported link or embed.

## Route

`/survey/:publicId`

The public ID resolves to the supported Formbricks public survey experience. The route may redirect to the Formbricks-hosted link survey or render an officially supported embed.

## Rules

- Do not build a separate InsightForge response engine.
- Formbricks owns question rendering, navigation, validation, conditional logic, partial-response behavior, completion, recall behavior, and closed/unavailable messaging.
- The respondent does not need an InsightForge owner session.
- Never expose the Formbricks Management API key.
- Use only documented Formbricks public links, embeds, or SDK behavior.
- Formbricks branding follows the selected plan.

## Page States

- Loading public survey
- Survey available
- Formbricks completion/ending state
- Survey unavailable or closed
- Invalid public ID
- Network or embed failure

## Response Counting

Formbricks currently defines a completed or partial answer to a survey as a response for plan usage. The public experience must follow Formbricks response handling rather than custom counting rules.

## Navigation

`Published survey link -> Public Survey -> Formbricks completion state`
