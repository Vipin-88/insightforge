# InsightForge Survey Preview Page

## Purpose

The Survey Preview page controls the transition from an editable survey design to an activated testing survey and finally to a live survey. It lets the project owner test the respondent flow, clear test data, review reports, and launch the survey.

## Page Goal

Allow a project owner to validate the survey and its logic in an embedded testing experience before launching an immutable live survey.

## Entry Rule

`Preview Survey` is available from Survey Designer only after:

- at least five countable custom questions are saved
- all question validation is valid
- all If, Skip If, and Terminate logic is valid

Countable custom questions exclude Text Only, Standard Screener, and Demographic questions.

## Page States

### Before Activation

The page displays the project context and an `Activate Survey` primary action. The respondent survey is not rendered yet.

### Activated Testing State

After activation, the respondent survey renders directly inside the Survey Preview page.

In this state:

- questionnaire editing remains available in Survey Designer
- changes to the questionnaire are reflected in the testing survey
- test responses can be submitted
- `Restart Survey`, `Reset Data`, and `View Report` are available
- the embedded testing survey supports `Previous` and `Next`

No survey link is shown in the activated testing state.

### Live State

After launch:

- the project status is `Live`
- all testing data is cleared automatically
- Survey Designer becomes read-only
- Reset Data is unavailable
- a `Survey Link` action is available
- View Report remains available

## Activate Survey

### Action

`Activate Survey` makes the embedded testing survey available on the Survey Preview page.

### Result

- changes the project status from `Draft` to `Preview`
- renders the respondent testing flow inside the page
- enables Restart Survey
- enables Reset Data
- enables View Report
- allows further questionnaire editing in Survey Designer

## Embedded Testing Survey

The testing survey must render the questionnaire exactly as a respondent would experience it.

### Testing Navigation

- one item is shown at a time, including Text Only content screens
- show progress through the visible survey flow
- provide `Previous` and `Next` actions
- enforce Required-question validation before `Next`
- apply configured logic immediately as answers change

### Logic Behavior

- `If`: display questions only when configured conditions are met
- `Skip If`: move the respondent to the configured later question when conditions are met
- `Terminate`: end the survey only when configured on a Screener question

### Testing Completion

After a successful test submission, show:

- `Response submitted`
- `Restart Survey`
- `View Report`

Test responses are persisted through the Survey Preview API so Reports can use them until reset or launch.

### Testing Data After Questionnaire Changes

Testing responses are protected by a question revision number in addition to immutable UUIDs.

- Editing Question ID, Question Label, Question Text, or Helper Text keeps test responses.
- Editing answer options, Matrix rows or columns, ranking items, selection limits, or response validation invalidates only that question's existing testing answers. Reports use only answers matching the current question revision.
- Adding a question keeps prior test responses. Its report base begins with responses submitted after it was added.
- Deleting a question removes only that question's testing answers and report result.
- Changing If, Skip If, or Terminate logic requires a final confirmation dialog and clears all submitted testing responses for the project, because routing can affect later question bases.
- These rules apply only in Preview testing. Live and Closed surveys cannot be edited.

### Testing Termination

When a respondent is terminated in Screener:

- show a clear termination/end screen
- allow the project owner to use `Restart Survey`
- retain termination data internally for audit purposes
- do not include the partial terminated response in Reports

## Restart Survey

`Restart Survey` clears only the answers in the current in-progress testing session and returns the embedded survey to its first item.

It does not remove previously submitted test responses from Reports.

## Reset Data

`Reset Data` clears all submitted testing responses for the project.

### Confirmation

Show a confirmation dialog before clearing test data.

Suggested content:

- Title: `Reset test data?`
- Message: `This will permanently clear all submitted test responses and empty the report data for this project.`
- Secondary action: `Cancel`
- Primary action: `Reset Data`

After confirmation:

- clear all project test-response data through application services
- reset Report data to its empty state
- reset the current embedded survey session
- retain the questionnaire and its configuration

## View Report

`View Report` becomes available after the survey is activated.

- It opens the project Report page.
- Before any eligible responses are submitted, the Report page shows its empty state.
- Testing responses are visible in Reports until Reset Data or Launch Survey clears them.

## Launch Survey

`Launch Survey` is available from the activated testing state.

### Confirmation Modal

Launching has important consequences and requires confirmation.

- Title: `Launch survey?`
- Message: `Launching will permanently clear all test responses. The survey will become live, and its design will be locked and cannot be edited.`
- Secondary action: `Cancel`
- Primary action: `Launch Survey`

### Launch Result

After confirmation:

1. Clear all testing responses for the project.
2. Set the project status to `Live`.
3. Make the Survey Designer read-only.
4. Remove embedded testing controls.
5. Make Survey Link and View Report available.

## Survey Link and Live Survey

### Survey Link

Survey Link is shown only after the project is launched.

- Each click opens a fresh respondent session in a new browser tab.
- The live respondent page does not show InsightForge workspace navigation, builder controls, test controls, or Report controls.
- Each valid live answer is persisted through the Live Survey API when the respondent clicks `Next`. Reports retrieve the saved response data through the Reports API.

### Live Navigation

The live survey is forward-only:

- show `Next`
- do not show `Previous`
- do not provide in-survey access to earlier answers
- validate required questions before continuing
- apply If, Skip If, and Terminate rules exactly as configured

### Live Completion

After a successful live response submission, show a simple thank-you screen only.

### Live Termination

When a respondent is terminated in Screener:

- show a clear end screen
- do not include the partial terminated response in Reports
- retain the termination internally for audit purposes

### Closed Survey

After Close Project, the Survey Link shows `This survey is closed.` and does not accept new responses. Reports remain available in read-only mode.

## Editing and Data Rules

- Draft and Preview projects, including activated testing surveys, remain editable in Survey Designer.
- Live and Closed projects are read-only in Survey Designer and Project Details.
- Closed is final in V1 and cannot be reopened.
- Reset Data is available only during activated testing.
- Launch Survey automatically resets all testing responses.
- A live survey continues to accept new respondent submissions through Survey Link.

## Error, Loading, and Empty States

Support the following states:

- activation loading and failure
- testing response submission loading and failure
- reset data loading and failure
- launch loading and failure
- live response submission loading and failure
- required-answer validation
- invalid or broken logic blocking activation and launch
- Report empty state when no eligible responses exist
- clear feedback when a survey is already Live or Closed

Failed actions must retain safe existing state and show a clear retry path.

## Persistence and Technical Rules

- The page uses production-style Survey Preview and Live Survey API contracts.
- Store sessions, testing responses, live responses, and survey state behind API services.
- Components must not depend on Mock Backend, JSON seed data, or LocalStorage.
- Use Angular reactive forms, RxJS, strict TypeScript, and maintainable service-based business logic
- Use Angular Material for dialogs, validation feedback, and standard controls
- Preserve survey and response identity through immutable internal UUIDs

## Navigation Flow

`Survey Designer` -> `Survey Preview` -> `Activate Survey` -> embedded testing survey -> `Launch Survey` -> `Survey Link` -> live survey in new tab

Reports can be opened from the activated testing state and after launch.
