# InsightForge Architecture

## Goal

InsightForge uses a simple business-folder structure, inspired by the easy-to-find Inqueries areas for survey input and reporting. It is a new frontend-only application, not a modification of Inqueries. V1 does not create a production server or database, but the frontend is built against production-style API contracts from the start.

Use clear English names. Keep the UI in English, with Germany/EU-friendly date, time, accessibility, privacy, and confirmation behavior.

## What We Keep From Inqueries

- Clear business areas for survey work and reporting.
- Dedicated survey code in one area instead of spreading it across unrelated pages.
- Shared header, sidebar, loading, and notification behavior.
- Clear business areas that make page ownership easy to find.
- Small components for specific UI actions, such as Copy Question.

## What We Improve

- Do not create one large service for session, storage, navigation, modal state, and unrelated feature rules.
- Do not let a page component become thousands of lines long.
- Do not access LocalStorage from components.
- Do not use `any` for survey, response, or report data.
- Do not copy legacy libraries that InsightForge does not need.

## Root Tree

```text
insightforge/
  docs/
    insightforge/

  playwright/                   # fully portable Playwright project
    package.json
    package-lock.json
    playwright.config.ts
    .gitignore
    README.md
    node_modules/                # created locally; never committed
    pages/
    specs/
    test-data/

  src/
    app/
      common/
      services/
      auth/
      home/
      project/
      survey/
      reports/
      app.component.ts
      app.config.ts
      app.routes.ts

    mock-backend/

    assets/
    styles.css
    main.ts

  angular.json
  package.json                   # Angular dependencies only
  tsconfig.json
```

All Playwright files belong inside `playwright/`. Run `npm install` inside that folder to create `playwright/node_modules/`. Moving only that folder to another repository is supported after setting its base URL.

## Application Tree

```text
src/app/
  common/
    layout/
    ui/
    dialogs/
    notifications/
    guards/

  services/
    urls.service.ts
    http.service.ts
    api-response.types.ts

  auth/
    login/
    auth.service.ts
    session-storage.service.ts
    state/

  home/
    home-page/
    components/
    home.service.ts
    state/

  project/
    create-project/
    project.types.ts
    project.service.ts

  survey/
    models/
    engine/
    designer/
    preview/
    runtime/
    survey.service.ts
    state/

  reports/
    reports-page/
    components/
    report-aggregation.service.ts
    report.service.ts
    state/
    chart-colors.ts

  app.component.ts
  app.config.ts
  app.routes.ts
```

## Purpose of Each Folder

| Folder | Purpose |
| --- | --- |
| `common` | Shared application behavior that is not specific to Login, Project, Survey, or Reports. |
| `common/layout` | The persistent signed-in page frame: app layout, main header, and main sidebar. |
| `common/ui` | Small shared loading, empty, error, and status-badge views. Angular Material provides the actual spinner and progress-bar controls. |
| `common/dialogs` | Shared Material confirmation dialog used for delete, reset, launch, and unsaved changes. |
| `common/notifications` | One Material SnackBar service for all user feedback. |
| `common/guards` | Route checks for authentication, a valid project, and a live survey link. |
| `services` | Frontend URL definitions, the shared HTTP service, and the typed API response envelope used by feature services and NgRx Effects. |
| `auth` | Login page, session state, sign-in/sign-out, and persisted authenticated session. |
| `home` | Home page, project table UI, search, pagination, copy, delete, bulk delete, Home state, and Home service. |
| `project` | Create/Update Project page, project persistence, unique-name validation, and Project service. |
| `survey` | All survey-only models, rules, design, testing preview, and respondent runtime. |
| `reports` | Highcharts report cards, table views, response bases, and report aggregation display. |

## Common Folder

```text
common/
  layout/
    app-layout/
    main-header/
    main-sidebar/

  ui/
    loading-state/
    empty-state/
    error-state/
    status-badge/

  dialogs/
    confirmation-dialog/

  notifications/
    notification.service.ts

  guards/
    auth.guard.ts
    project.guard.ts
    live-survey.guard.ts

```

Use `common` only when more than one business area needs the same item. Do not put feature-specific components here just because they are reusable once.

`layout` means the permanent arrangement around signed-in pages, not visual styling. If you need to find the header or sidebar, they are explicitly named `main-header/` and `main-sidebar/`. `app-layout/` places them around the routed page content and is only used after login.

`ui` does not replace Angular Material. It gives the app a consistent loading, empty, error, and status presentation while using `mat-spinner`, `mat-progress-bar`, and normal Material controls underneath. No loader library is needed: Angular Material already provides accessible, maintained loading controls.

There is intentionally no `chart-table-toggle/` in `common/ui`. It is only used by Reports, so it belongs inside `reports/components/report-question/` and can simply be two Material icon buttons or a `mat-button-toggle-group`.

`dialogs` contains one configurable confirmation dialog for Delete Project, Delete Question, Reset Data, Launch Survey, Close Project, removal of termination logic, logic-change test-data reset, and unsaved changes. It prevents inconsistent wording and missing Cancel actions.

`notifications` is a tiny wrapper around Angular Material `MatSnackBar`, not a second notification library. Feature code calls one readable method such as `notifications.success("Project created.")`; the wrapper keeps duration, position, accessibility, and success/error styling consistent.

`guards` are small route safety checks, not UI components:

- `auth.guard.ts` sends an unsigned-in visitor to Login before they can open Home, Designer, Preview, or Reports.
- `project.guard.ts` checks that the project ID in a project route exists; an invalid or deleted URL returns safely to Home.
- `live-survey.guard.ts` checks public survey availability without owner authentication. Only Live projects accept responses; Closed projects render `This survey is closed.` Draft, missing, and Preview projects cannot run as live questionnaires. The API also checks status on every respondent write, including completion.

All visual styling uses Tailwind utility classes and normal CSS. Keep global CSS variables and any necessary Angular Material visual overrides in `src/styles.css`; use component CSS files only for styles that are too specific or complex for clear Tailwind utilities. No `.scss` files are required. Configure `Europe/Berlin` locale behavior in `app.config.ts` and use Angular date and number pipes rather than a separate locale folder.

The Highcharts palette belongs in `reports/chart-colors.ts`, because Reports is its only user. It remains TypeScript because Highcharts configuration is TypeScript, not CSS.

## Frontend API Services

```text
app/services/
  urls.service.ts
  http.service.ts
  api-response.types.ts
```

These files are frontend code:

- `UrlsService` contains future POST endpoint paths, grouped separately by Auth, Home, Project, Survey Designer, Survey Preview, Live Survey, and Reports.
- `HttpService` is the frontend API caller. It adds tokens to secured POST requests and returns typed RxJS Observables.
- `api-response.types.ts` defines the shared `header` and `response` API envelope.
- `HttpService` exposes production-style POST API calls to feature services. V1 routes those calls to the Mock Backend; production routes them through Angular `HttpClient`. Feature services, components, NgRx, and business rules do not change.

## Mock Backend Folder

```text
src/mock-backend/
  mock-backend.service.ts

  mock-api/
    auth.mock-api.service.ts
    home.mock-api.service.ts
    project.mock-api.service.ts
    survey-designer.mock-api.service.ts
    survey-preview.mock-api.service.ts
    live-survey.mock-api.service.ts
    reports.mock-api.service.ts

  storage/
    storage.service.ts

  seed-data/
    users.json
    projects.json
    standard-screener.json
    demographics.json
    responses.json

  mock-network.service.ts
```

Purpose:

- `mock-backend.service.ts` is the server-style entry point. It routes an API action to the relevant page mock API service.
- Mock API services provide server-like behavior: validate workspace tokens for secured endpoints, validate public respondent operations independently, apply persistence operations, and return the fixed API response envelope.
- Mock-backend storage is the only place that reads or writes the encrypted `mockBackend` LocalStorage entry. Frontend session storage separately owns `masterData`.
- JSON seed data provides the initial portfolio demonstration content.
- `mock-network.service.ts` provides realistic delay and controlled failures for loading and error states.

Data always follows this path:

```text
Page Component -> NgRx Effect or Feature Service -> Frontend HttpService -> POST API contract
```

V1 implementation path:

```text
Frontend HttpService -> Mock Backend -> Storage -> encrypted mockBackend
```

Production implementation path:

```text
Frontend HttpService -> Angular HttpClient -> Real API -> Server database
```

JSON files are seed data only for the Mock Backend. They initialise `mockBackend` on first use. After that, the mock implementation persists changes in encrypted LocalStorage because browser code cannot safely write back to a packaged JSON file. Frontend features never know or depend on this implementation detail. V1 data is local to the browser origin/profile; participation from another device requires a shared real backend.

### API Contract

Every API returns this envelope:

```text
{
  "header": {
    "code": 200,
    "message": "Projects loaded successfully."
  },
  "response": {}
}
```

`response` is an object or array defined by that API. Every secured workspace request includes `apiToken` in its payload and the header token in the `Authorization` header. Login and public Live Survey APIs send neither workspace token. Public respondent APIs use a separate attempt/session ID to associate answers, never require the owner's session, and expose no project-management or report operations.

Define explicit TypeScript request/response models for each endpoint. Validation responses include typed field errors where applicable. Mutations carry expected revisions to reject stale writes; answer-save and completion operations use stable request IDs for duplicate-safe retries. Final submission validates the eligible route and changes response status atomically. Public API errors remain on the respondent page and do not trigger owner-login redirects.

| Code | Meaning | Frontend behavior |
| --- | --- | --- |
| `200` | Successful read or completed action | Update state; show a success snackbar only for a user-initiated mutation. |
| `201` | Successfully created | Update state and show the backend message. |
| `400` | Invalid or incomplete API request | Keep the user on the page and show the backend message. |
| `401` | Missing, invalid, or expired workspace token | For secured workspace calls, clear owner session data, show the backend message, and navigate to Login. Public respondent errors never redirect to owner Login. |
| `403` | User is authenticated but not permitted | Keep the session and show the backend message. |
| `404` | Requested item does not exist | Show the backend message and navigate safely when appropriate. |
| `409` | Duplicate name/identity or stale revision | Keep entered data; show field conflicts inline or offer reload/reconciliation for stale edits. |
| `422` | Business validation failed | Keep entered data and show the backend message. |
| `500` | Unexpected mock or server failure | Preserve safe state and show a retry path. |

### Session and Persistence

There is one seeded end user. Use two encrypted LocalStorage entries with separate responsibilities:

```text
masterData
  apiToken
  headerToken
  user
  storageVersion

mockBackend
  users
  authSessions
  projects
  surveys
  respondentSessions
  responses
  storageVersion
```

`AuthService` uses `auth/session-storage.service.ts` to persist only the frontend session in `masterData`. Mock storage owns the authoritative database in `mockBackend`, including server-style session validation records. Do not duplicate projects, surveys, or responses in `masterData`. NgRx restores session state through AuthService and loads business data through API services. Components never access, decrypt, or mutate either entry directly.

Use native Web Crypto AES-GCM, with a fresh random IV on every encryption and a versioned ciphertext envelope. Storage-entry names are not encryption keys. Keep encryption/key access behind a small shared technical adapter, separate from the two storage owners. CryptoJS is not needed. The browser must retain or recover key access to decrypt after refresh; this demo encryption prevents casual reading of JSON, not access by someone controlling the browser or same-origin code. Never present a bundled key as a production secret. Production authentication and key management require backend design. On decryption/version failure, show a recoverable storage error rather than silently replacing existing data with seed data.

V1 mock owner sessions have no time-based expiry. Restore persisted authentication locally after refresh or browser reopening; do not run frontend expiry timers, warnings, activity tracking, or automatic session refresh requests. The backend owns token validity. Explicit logout invalidates the mock owner session and clears `masterData` and owner frontend state, retaining `mockBackend` business data. A secured API 401 also clears owner authentication and redirects to Login; a 403 preserves authentication and displays the permission error. Login failures and public respondent requests do not trigger the secured-request redirect. Live attempts remain independent of owner login. Synchronize owner logout across tabs, and reject stale concurrent data writes through revision checks. Each Survey Link click creates a fresh attempt; refresh resumes that tab's attempt at the last saved position without reopening accepted live answers.

## Auth Folder

```text
auth/
  login/
    login-page.component.ts
  auth.service.ts
  session-storage.service.ts
  state/
```

Purpose: sign in, session persistence, validation, invalid-credential state, route protection, and sign out.

## Home Folder

```text
home/
  home-page/
  components/
    project-toolbar/
    project-table/
    project-row-actions/
    project-pagination/
  home.service.ts
  state/
```

Purpose: Home title, search, 15-project pagination, current-page selection, bulk delete, and Project actions.

`home-page` is the routed page. It loads data through `HomeService`, passes data into child components, and responds to their events.

The child components only render and emit intent:

- `project-toolbar`: search, Create Project, and bulk-delete action.
- `project-table`: project rows, checkboxes, status, and row actions.
- `project-row-actions`: Open Designer, Preview, Reports, Copy, and Delete actions.
- `project-pagination`: Previous, Next, current-page input, and maximum-page display.

## Project Folder

```text
project/
  create-project/
  project.types.ts
  project.service.ts
```

Purpose: Create or update a project's Name, Description, and Panel. It is also the destination when a user opens a Project Name from Home.

The Create Project form remains inside `create-project/` because it is small and has no second reuse case in V1. `HomeService` owns Home search, pagination, copy, single delete, and bulk delete. `ProjectService` owns create, unique-name validation, and project-detail updates.

The same page serves a new project and an existing project's details. An existing project opens with its saved fields and uses `Update Project` to persist changes.

## Survey Folder

All survey code is kept in this single folder.

```text
survey/
  models/
    survey.types.ts
    survey-section.types.ts
    question.types.ts
    option.types.ts
    logic-rule.types.ts
    response.types.ts

  engine/
    survey-validation.service.ts
    survey-logic.service.ts
    survey-flow.service.ts

  designer/
    survey-designer-page/
    components/
      question-library/
      survey-canvas/
      survey-section/
      question-card/
      question-editor/
      question-logic-editor/
      copy-question-dialog/
      question-editors/
        text-only-editor/
        single-choice-editor/
        multiple-choice-editor/
        open-text-editor/
        matrix-editor/
        drag-drop-ranking-editor/

  preview/
    survey-preview-page/

  runtime/
    live-survey-page/
    survey-runner/
    question-renderers/
      text-only-renderer/
      single-choice-renderer/
      multiple-choice-renderer/
      open-text-renderer/
      matrix-renderer/
      drag-drop-ranking-renderer/
    response-session.service.ts

  survey.service.ts
  state/
```

Purpose of survey parts:

| Part | Purpose |
| --- | --- |
| `models` | Strict survey, question, option, logic, UUID, and response types. `project.types.ts` stays in Project because Home and Project Details need it without depending on Survey. |
| `engine` | Shared validation, If, Skip If, Terminate, and survey-flow rules. No UI code or response state. |
| `designer` | Two-column Survey Designer, question library, drag/drop, inline edit, copy, delete, and logic UI. |
| `preview` | Activate Survey, embedded testing controls, Reset Data, Launch Survey, and Survey Link. These remain inside the routed page because they have no reuse case. |
| `runtime` | Respondent-facing survey UI. `survey-runner` owns progress, navigation, completion, and termination; it is reused for embedded testing and the new-tab live survey. |
| `survey.service.ts` | Small facade used by survey pages. It coordinates the engine and `HttpService`; it must not become a giant catch-all service. |
| `state` | NgRx state only for saved active survey, status, and shared asynchronous actions. |

### Designer Rules

- Use Angular CDK for section/question drag and drop.
- Use Reactive Forms for the one active add/edit question card.
- Custom questions can move between sections; Standard Screener and Demographics stay in their own sections.
- Question UUIDs are created on first save and never change.
- Custom and Demographic Question IDs and labels are user-editable but unique within a project. Standard Screener identity and configuration are fixed.
- Only Custom questions can be copied individually. Text Only copies do not consume the custom-question limit; whole-project copies include seeded questions and remap all logic identities.
- Live and Closed surveys are read-only.

### Runtime Rules

- Survey Preview uses Runtime in testing mode with Previous and Next.
- Live Survey Link uses Runtime in live mode with Next only.
- The engine decides visible questions and applies If, Skip If, and Screener-only Terminate rules.
- If references earlier answers; Skip If and Terminate may reference current or earlier answers. On Next, validate, evaluate termination, evaluate ordered skip rules, then find the next visible item. The Designer document defines the complete evaluation contract.
- Changing an earlier testing answer removes answers bypassed by the new route. Only completed, non-terminated responses are eligible for Reports.
- Text Only is rendered but does not count toward the custom question limit or report results.

## Reports Folder

```text
reports/
  reports-page/
  components/
    report-question/
    report-chart/
    report-table/
  report-aggregation.service.ts
  report.service.ts
  state/
  chart-colors.ts
```

Purpose:

- Render all reportable questions in one scrolling page.
- Start every card in Chart view and allow independent Chart/Table switching.
- Show full question text below the chart or table.
- Use Highcharts for charts and its export control.
- Use Angular Material tables for table view.
- Calculate `Base: n=` from respondents who reached the question.
- Omit Text Only from Reports.
- Keep response-base display inside `report-question`; it does not need a separate component.

## Routes

```text
/login
/home
/projects/new
/projects/:projectId
/projects/:projectId/designer
/projects/:projectId/preview
/projects/:projectId/reports
/survey/:projectId              # live survey in a new tab
/not-found
```

`app.routes.ts` is the only route file. Keeping the full V1 route map in one short file is easier to understand than creating separate route files for six small features.

## Sidebar Navigation

Login and Home have no sidebar. The sidebar is visible on Create Project and every opened-project page.

- `Project Details` is always enabled and opens the Create/Update Project page.
- `Survey Designer`, `Survey Preview`, and `Reports` are disabled for an unsaved new project.
- For Draft projects, `Survey Preview` requires five saved valid countable custom questions and valid logic. After activation, Preview page access remains available through Preview, Live, and Closed, even if later edits reduce the count or break logic. Invalid questionnaires cannot run; launch still requires five valid countable custom questions. Unsaved-editor navigation uses the discard confirmation.
- `Reports` becomes available after activation, when status is Preview, Live, or Closed.
- Survey Designer remains visible but read-only when status is Live or Closed.

## State Rules

Use NgRx for:

- current signed-in user/session
- project list, API search, pagination, and loading state
- saved active survey and survey status
- activation/launch requests
- report data and report loading state

Use component or service state for:

- Reactive Forms
- one active question editor
- temporary dialog values
- current unsubmitted survey answers
- Chart/Table view selection for one report card

## Project Status

```text
Draft -> Preview -> Live -> Closed
```

- Draft: project and survey are editable.
- Preview: survey is activated and can be tested; editing is still allowed. It never automatically returns to Draft. Invalid edits block running, not access to the Preview page.
- Live: launching clears test data; survey design is read-only; Survey Link accepts live responses through the API.
- Closed: every project page is read-only and the survey accepts no responses.

`Close Project` appears only for a Live project on Project Details. It requires a final confirmation dialog before changing status to Closed.

Closed is final in V1. A Closed project cannot be reopened. Its Survey Link shows a closed-survey message, while Reports remain available in read-only mode.

## Shared Safety Rules

Use the common confirmation dialog for project delete, bulk delete, question delete, Reset Data, Launch Survey, Close Project, removal of termination logic, logic-change test-data reset, and unsaved changes.

Every dialog must state the consequence, provide Cancel, and make the final action clear. Use destructive red only for genuinely irreversible actions.

## Library-First Rules

| Need | Use |
| --- | --- |
| routing, guards, forms, dependency injection | Angular |
| shared state and async effects | NgRx |
| delayed mock calls and streams | RxJS |
| dialogs, snackbars, inputs, selects, tables, tooltips | Angular Material |
| drag/drop, focus management, live announcements | Angular CDK |
| layout and responsive styling | Tailwind CSS |
| charts and chart export | Highcharts with `highcharts-angular` |
| internal UUIDs | browser `crypto.randomUUID()` |
| demo browser-storage encryption | native Web Crypto AES-GCM |

Use `Europe/Berlin` for application date/time display. Display dates as `dd.MM.yyyy`, times as `HH:mm`, and numbers with German separators such as `1.234,56`, while keeping all UI copy in English.

Write custom code only for InsightForge rules: survey logic, question configuration, response handling, project status, mock persistence, and report aggregation.

## Playwright Folder

```text
playwright/
  package.json                 # Playwright dependency and scripts only
  package-lock.json            # locks Playwright dependencies
  playwright.config.ts         # all Playwright configuration
  .gitignore                   # ignores node_modules and test output
  README.md                    # setup and run instructions
  node_modules/                # local generated folder; never commit
  pages/                       # page objects
  specs/                       # test cases
  test-data/                   # test-only users, URLs, and constants
```

The Playwright suite is separate by design. It can be copied into another repository without taking Angular source files or a root Playwright configuration. Add `fixtures/` or `helpers/` only after the first shared fixture or helper is genuinely needed.

## Tests

Unit tests stay alongside the component, service, validator, selector, reducer, or survey-engine rule they test.

Playwright tests cover:

1. Login and session persistence.
2. Home search, pagination, actions, and bulk delete.
3. Create Project validation and unique names.
4. Survey Designer add, edit, drag/drop, copy, delete, and logic.
5. Activation, testing, Reset Data, launch, and Live read-only behavior.
6. New-tab Live Survey with forward-only navigation.
7. Reports charts, tables, bases, export, and empty state.
8. Keyboard use and destructive-action confirmations.
9. Persistent Preview access after edits, blocked invalid runners, and launch threshold revalidation.
10. Token-free live attempts, refresh/resume, completion retries, incomplete-response exclusion, and closing during an attempt.
11. Copy restrictions, project-copy UUID remapping, seeded defaults, and structural-versus-logic test-data resets.

Unit tests cover logic precedence, ordered competing skips, missing source answers, hidden destinations, backward-testing answer cleanup, and revision-aware report bases. Storage/session checks cover the two encrypted entries, logout retaining mock business data, and stale-write conflicts across tabs.

## Guardrails

- No production backend or database is created in V1; frontend features must not depend on Mock Backend or LocalStorage details.
- No additional library when Angular or an approved library already solves the need.
- No `any` in domain models or API contracts.
- No duplicate Project Name, Question ID, or Question Label in their required scope.
- No activation or launch with invalid survey logic.
- No Previous button, Reset Data, or survey editing after Live or Closed.
- No Playwright configuration, dependency, or test file outside `playwright/`.
