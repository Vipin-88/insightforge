# InsightForge Home Page

## Purpose

The Home page is the main workspace landing page after login. It helps users:

- view existing projects
- search projects
- create a new project
- open work already in progress
- manage projects through single and bulk actions

This page is not a marketing page. It is a product workspace page.

## Page Goal

Allow a signed-in user to quickly continue working on an existing project or create a new one.

## Layout Direction

- Calm enterprise layout
- Structured and minimal
- English copy
- No subtitle under the page title
- Subtle Germany-inspired professionalism
- Main header must be implemented as a separate reusable component
- No project sidebar is shown on Home

## Page Title

`Home`

## Main Page Sections

### 1. Main Header Component

This must be a separate reusable component.

Expected responsibility:

- product branding
- top-level navigation if needed
- user menu / sign out entry

The Home page doc does not define the full internal structure of the header component. It only defines that the page depends on it.

### 2. Page Action Bar

This area appears near the top of the Home page content.

Contents:

- search input
- bulk delete icon
- `Create Project` primary button

### 3. Project Table

This is the main content of the page.

The table displays paginated project records.

### 4. Pagination Area

This appears below the table.

Contents:

- `Previous` button
- `Next` button
- current page input
- maximum page display

## Search Behavior

- Search must be API based
- Search must not be implemented as frontend-only filtering of already rendered rows
- Search input should trigger project retrieval through the data access layer
- Loading, error, and empty states must be supported during search
- Search matches Project Name, Short Description, and Owner
- Default result order is Last Updated descending

## Primary Action

### Create Project

Placement:

- top-right primary button inside the Home page content area

Behavior:

- starts the questionnaire-project creation flow
- after the project and corresponding Formbricks survey are created, navigates to Survey Designer

## Project Table Structure

Each table row represents one project.

### Columns

1. `S.No`
2. `Project Name`
3. `Short Description`
4. `Last Updated`
5. `Owner`
6. `Status`
7. `Action`

### Row Selection

- Each row includes a checkbox for selection
- Checkbox selection supports bulk delete
- Selection works on the current page only
- Selections do not persist across paginated pages

## Project Name Behavior

- Clicking the `Project Name` opens `Project Details` with the project's saved Name, Description, and Panel

## Status Values

Allowed V1 project statuses:

- `Draft`
- `Preview`
- `Live`
- `Closed`

## Per-Row Actions

The `Action` column can expose the following actions:

- `Open Designer`
- `Survey Preview` when Draft eligibility is met, or always after activation (Preview, Live, or Closed)
- `View Report` if available
- `Copy`
- `Delete`

Owner comes from the authenticated InsightForge user returned by the API. It is not hard-coded or seeded in the page.

## Copy Project

Clicking `Copy` opens a confirmation modal with one required field: `New Project Name`.

- The new Project Name must be unique using the same trim and case-insensitive validation as Create Project.
- Description and Panel copy from the original project.
- The full questionnaire copies: Screener, Questions, Demographics, question configuration, ordering, and logic.
- The copied project, questions, options, Matrix rows, Matrix columns, ranking items, and logic rules receive new immutable UUIDs. Remap every internal logic reference to the corresponding copied entity. Whole-project copying includes seeded Screener and Demographic questions; their prohibition on individual question copying does not restrict project copying.
- The copied project starts as `Draft`.
- Activation state, testing responses, live responses, report data, and the original status do not copy.

## Bulk Delete Behavior

### Placement

- Bulk delete icon should appear in the top action area near search and create project controls

### State Rules

- Delete icon is visible in the action area
- Delete icon remains disabled until at least one checkbox is selected
- Delete icon becomes active when one or more rows are selected on the current page

### Scope

- Bulk delete applies only to selected rows from the current page
- Delete and bulk delete are available only for Draft and Preview projects.
- Live and Closed projects cannot be deleted from Home.

## Pagination Rules

- Each page displays 15 projects
- Pagination must support:
  - `Previous`
  - `Next`
  - page number input
  - maximum page display

### Page Number Input Rules

- User may enter a page number manually
- Entered value must not exceed the maximum page number
- Invalid values must be blocked or corrected

## Page States

### Loading State

Show while fetching project data from the Project API.

Expected behavior:

- table content does not flash stale data unexpectedly
- loading indicator or skeleton is shown

### Empty State

Show when no projects are available.

Suggested content:

- message indicating no projects exist
- primary CTA to create a project

### Search Empty State

Show when search returns no matching projects.

Suggested content:

- message indicating no matching projects were found
- option to clear or change search

### Error State

Show when project retrieval fails.

Expected behavior:

- clear error message
- retry path

## Navigation Flow

From Home, the user can:

- create a new project
- open a project in Project Details by clicking its name
- open a project directly in Survey Designer through `Open Designer`
- open Survey Preview if available
- open Reports if available

## Persistence and Data Handling

- Project data must come through the InsightForge Project API
- Each questionnaire project maps to a Formbricks survey and stores its provider survey ID behind the API boundary
- Search, pagination, copy, close, and delete/retire behavior must be validated against supported Formbricks operations during the compatibility proof of concept
- If Description, Panel, or other InsightForge-only metadata cannot be stored in Formbricks, the server-side application layer owns that metadata
- Business logic should stay out of components where possible
- Components must not depend on Mock Backend, JSON seed data, or LocalStorage
- Angular never sends a Formbricks management key; the server-side adapter calls Formbricks
- Data persistence remains behind API and feature services

## Technical Notes

- Use Angular-native solutions
- Use Angular Material for standard UI components where appropriate
- Use service-based data access
- Use maintainable state handling
- Support loading, error, and empty states
- Keep the page production-quality and testable
