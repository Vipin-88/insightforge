# InsightForge Create Survey Flow

## Status

Create Survey is not a separate InsightForge page. It is a focused action started from Home.

This document remains only to describe that action and replaces the former Create Project page requirement.

## Flow

1. The owner selects `Create Survey` on Home.
2. InsightForge collects the survey name and the first open-text question required by Formbricks.
3. The secured InsightForge server calls the Formbricks Management API.
4. Formbricks returns the created survey.
5. InsightForge opens the new draft in Survey Designer.

## Rules

- Formbricks supplies the survey identity and remains the source of truth.
- Do not require Panel, fixed project status, automatically seeded questions, or other former mock-project fields.
- The first question is written by the owner. Additional questions are added in Survey Designer.
- Add optional InsightForge metadata only when a real product need is approved and a storage location is defined.
- The Formbricks Management API key remains server-side.
- On failure, retain the entered values and offer retry without creating duplicate surveys.

## Supported States

- Ready
- Validating required Formbricks fields
- Creating
- Creation success and navigation to Survey Designer
- Creation failure and retry
