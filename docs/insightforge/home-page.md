# InsightForge Home Page

## Purpose

Home is the signed-in owner's survey workspace. It lists Formbricks surveys available through the secured InsightForge API and provides the entry point for creating or opening a survey.

## Layout

- Keep the page background white and use the available screen width with modest side padding.
- Keep status filters on the left and survey search with the create action on the right.
- Keep the survey table in the remaining page height. Its rows scroll while the table header and page controls stay in place.
- Use compact table rows and consistent, modest corner rounding.

## Main Actions

- List available surveys.
- Create a link survey.
- Filter the list by all surveys, drafts, or active surveys.
- Search surveys by name.
- Open a survey's details and review its saved questions.
- Open Preview for a survey.
- Open Reports for a survey.
- Use other survey-management actions only when they are documented by the current Formbricks API.

## Create Survey

`Create Survey` is an action on Home, not a separate application page.

1. The owner enters a survey name and writes the first open-text question.
2. InsightForge sends the request to its server-side API.
3. The server-side adapter creates the Formbricks survey.
4. On success, InsightForge opens the new draft in Survey Designer.

Formbricks requires at least one question when creating a survey. InsightForge asks the owner for that question instead of silently inserting a placeholder. More questions can be added in Survey Designer.

Do not require custom Project fields such as Panel unless they are intentionally added as InsightForge-owned metadata later.

## Survey List

Each item displays only data available from the supported Formbricks survey contract, such as:

- survey name;
- survey type or channel when provided;
- current published/status information when provided;
- last-updated information when provided;
- supported actions.

Do not invent a separate Draft/Preview/Live/Closed lifecycle if it differs from Formbricks.

## Page States

- Loading surveys
- Empty workspace
- Surveys loaded
- Create in progress
- API or network error with retry
- Unauthorized session

## Data Rules

- Formbricks is the source of truth for survey records.
- Survey data comes through the InsightForge API and Formbricks adapter.
- Angular never receives the Formbricks Management API key.
- Components do not depend on the runtime mock backend, seed JSON, or local storage.
- Search, sorting, pagination, duplication, deletion, and closing are added only when the selected Formbricks API officially supports the required operation.

## Navigation

- `Home -> Create Survey -> Survey Designer`
- `Home -> Open Survey -> Survey details`
- `Home -> Preview`
- `Home -> Reports`
