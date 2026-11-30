# InsightForge Create Project Page

## Purpose

The Create Project page captures the minimal information needed to create an InsightForge project. It is intentionally focused: survey design begins in the Survey Designer, not on this page.

## Page Goal

Allow a signed-in user to create a unique project or update saved project details.

## Layout Direction

- Uses the project sidebar navigation; Home and Login do not show a sidebar
- Calm enterprise layout with English copy and subtle Germany-inspired professionalism
- No Back or Cancel button is needed because the sidebar provides navigation
- The primary page action appears in the top-right of the content area
- On a new unsaved project, Project Details is active while Survey Designer, Survey Preview, and Reports are disabled

## New Project Form

### Fields

| Field | Required | Rules |
| --- | --- | --- |
| Project Name | Yes | 3 to 100 characters; must be unique |
| Description | No | Maximum 500 characters |
| Panel | Yes | One selection only |

### Panel Options

Seed the dropdown with realistic panel providers:

- Dynata
- Cint
- Kantar
- Toluna
- Catalina

## Create Action

### Create

Before a project exists, the top-right primary button is labeled `Create`.

When clicked:

1. Validate the form.
2. Check the project name through the Project API.
3. If valid, show a loading state and disable repeated submission.
4. Create the project with initial status `Draft`.
5. Persist the project through the Project API.
6. Automatically navigate to that project's Survey Designer.

## Duplicate Project Name Validation

- Duplicate project names are not allowed.
- Name matching must ignore leading and trailing spaces.
- Name matching must be case-insensitive.
- The Project API, not the component, performs the uniqueness check.

When a duplicate is found, show this inline error:

`A project with this name already exists.`

The user remains on the page and all entered values are retained.

## Existing Project Details and Editing

Clicking a Project Name on Home opens this page with the saved Project Name, Description, and Panel.

The fields are editable. The top-right primary action is `Update Project`.

- The same validation rules apply, including unique project name validation.
- The current project's unchanged name remains valid.
- Project Details is read-only when the project status is Live or Closed.

### Update Project

When the user clicks `Update Project`:

1. Validate the editable fields.
2. Check for a duplicate project name through the Project API.
3. Show loading state and prevent duplicate submission.
4. Persist the updated project through application services.
5. Keep the updated values visible on the page.

## Close Project

`Close Project` is visible only when the project status is Live. It requires a final confirmation dialog explaining that the project becomes Closed, every project page becomes read-only, and the live survey stops accepting responses. Closed is final in V1 and cannot be reopened.

## Validation and Error States

### Required and Format Validation

Show inline errors for:

- missing Project Name
- Project Name shorter than 3 characters
- Project Name longer than 100 characters
- Description longer than 500 characters
- missing Panel selection

### Save Failure

If the API fails during creation or update:

- retain all form values
- re-enable the primary action
- show: `Unable to save the project. Please try again.`

## Loading State

During `Create` or `Update Project`:

- Disable the primary action.
- Show a loading indicator on or inside the button.
- Prevent repeated submissions.
- Keep entered values visible.

## Unsaved Changes

If a user has unsaved values in a new or existing project form and attempts to leave through application navigation (including sidebar, header, or route changes), show a confirmation dialog before discarding changes. Cancel keeps the form intact. Use the browser native unsaved-changes warning for refresh/tab close where supported. Concurrent updates use expected revisions; a stale-write conflict retains entered values and offers reload/reconciliation rather than overwriting another tab.

## Persistence and Data Handling

- The page uses provider-neutral InsightForge Project API contracts for all reads and writes.
- Creating a project also creates its mapped Formbricks survey through the server-side adapter; both IDs are returned as one application result.
- If the Formbricks survey is created but InsightForge metadata cannot be saved, the API must recover or report a retry-safe partial failure rather than silently creating duplicates.
- Project Name maps to the Formbricks survey name. Description and Panel use supported provider metadata or InsightForge-owned metadata, as decided by the proof of concept.
- The Formbricks management key is server-side only.
- API calls support loading, error, and retry behavior.
- Components must not depend on Mock Backend, JSON seed data, or LocalStorage.
- Creation and update logic stays out of components where possible.
- Use strict TypeScript, Angular reactive forms, RxJS, and Angular Material controls where appropriate.

## States to Support

- New project form
- Invalid form
- Duplicate name
- Creating
- Creation failure
- Existing project details
- Updating
- Update failure
- Live project close confirmation
- Unsaved-changes confirmation

## Navigation Flow

`Home` -> `Create Project` -> `Create` -> `Survey Designer`

For an existing project:

`Home` -> `Project Details` -> `Update Project` or `Survey Designer`
