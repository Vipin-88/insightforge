# InsightForge Survey Designer Page

## Purpose

The Survey Designer is the core InsightForge workspace. It lets users build a survey from approved question types and seeded questions, organize content into fixed survey sections, configure logic, and continue to Survey Preview.

There is no separate Create Survey page. A project owns one survey, which is designed here.

## Page Goal

Allow a user to create, edit, order, copy, delete, and configure survey questions while protecting valid survey structure and logic.

## Scope Boundaries

- The page uses provider-neutral InsightForge Survey Designer API contracts backed by the server-side Formbricks adapter.
- No AI features
- No quotas
- No piping variables
- No theme settings
- No custom survey sections or blocks
- Only the six approved question types are supported

## Layout

The page has two primary areas.

### Left: Question Library

An accordion-based library containing draggable sources.

Accordion headings:

1. `Standard Screener`
2. `Custom Questions`
3. `Demographics`

### Right: Survey Canvas

The canvas contains exactly three fixed sections:

1. `Screener`
2. `Questions`
3. `Demographics`

The Screener section always remains first. Questions and Demographics can be interchanged with Angular CDK drag and drop using their left-side section drag handles.

Each section can expand or collapse. When a valid library item is dragged over a collapsed section, that section opens automatically so the item can be dropped.

## Designer Header

The header shows project context and the current count of countable custom questions, for example `4 / 10 custom questions`.

### Preview Survey

The primary header action is `Preview Survey`.

- For Draft projects, it is visible only after at least five countable custom questions are saved.
- It opens Survey Preview for the current project.
- Before activation, it is unavailable while a question is being added or edited or the questionnaire/logic is invalid.
- Once activated, Preview page access remains available even below five questions or with invalid logic. Leaving an unsaved editor requires confirmation. Invalid questionnaires cannot run, and launch still requires five valid countable custom questions. Preview never automatically returns to Draft.

## Question Library

### Custom Questions

Custom Question cards show only the type name and provide a drag handle.

Supported V1 types:

1. `Text Only`
2. `Single Choice`
3. `Multiple Choice`
4. `Open Text`
5. `Matrix`
6. `Drag & Drop Ranking`

Custom questions can be added to Screener, Questions, or Demographics.

### Standard Screener

Standard Screener cards are prebuilt and can be added only to the Screener section.

Each card shows:

- question type
- Question ID
- Question Label
- truncated question text
- `See more` / `See less` control for full question text
- drag handle

Initial seed questions:

| ID | Label | Question |
| --- | --- | --- |
| S1 | Germany residency | Do you currently live in Germany? |
| S2 | Age eligibility | Which age group do you belong to? |
| S3 | Employment sector | Do you or anyone in your household work in any of the following industries? |
| S4 | Purchase influence | How involved are you in making purchase decisions for your household? |
| S5 | Category usage | How often do you purchase or use household cleaning products? |
| S6 | Participation consent | Do you agree to take part in this research survey? |

Standard Screener questions are not editable after they are added. Users may add or delete them from Screener.

### Standard Screener Seed Configuration

These are V1 demo defaults for an adult survey in Germany, not universal research eligibility criteria. All questions require an answer. Single Choice uses radio buttons. Show fixed termination rules in the library and saved card; they cannot be edited. When S6 is included, place it first in Screener so participation consent precedes other response questions. Question IDs do not determine display order.

| ID | Type | Options | Fixed termination |
| --- | --- | --- | --- |
| S1 | Single Choice | Yes; No | No |
| S2 | Single Choice | Under 18; 18–24; 25–34; 35–44; 45–54; 55–64; 65+ | Under 18 |
| S3 | Multiple Choice | Market research; Advertising or PR; Media; Retail; Other industries; None of these | None; industry exclusions are study-specific |
| S4 | Single Choice | Sole decision-maker; Shared decision-maker; Provide input; Not involved | None |
| S5 | Single Choice | Daily; Several times a week; Weekly; Monthly; Less often; Never | None |
| S6 | Single Choice | Agree; Do not agree | Do not agree |

S3 has minimum 1 selection and maximum equal to its option count. `None of these` is exclusive: selecting it clears other choices, and selecting another choice clears it. S5 uses the concrete demo category `household cleaning products`; V1 does not add a category editor or piping. Study-specific screening beyond these fixed templates belongs in Custom questions.

### Demographics

Demographic cards are prebuilt and can be added only to the Demographics section.

Each card has the same display pattern as Standard Screener cards.

Initial seed questions:

| ID | Label | Question |
| --- | --- | --- |
| D1 | Age group | Which age group do you belong to? |
| D2 | Gender | Which gender do you identify with? |
| D3 | Federal state | In which German federal state do you live? |
| D4 | Employment status | What is your main current employment status? |
| D5 | Household size | Including yourself, how many people live in your household? |
| D6 | Household income | What is your approximate monthly household net income? |

Sensitive demographic questions must include `Prefer not to say` where appropriate.

### Demographic Seed Configuration

All six seeds use required Single Choice radio questions. Selecting `Prefer not to say` is a valid answer. These editable demo defaults have no initial logic or termination rules.

| ID | Options |
| --- | --- |
| D1 | Under 18; 18–24; 25–34; 35–44; 45–54; 55–64; 65+; Prefer not to say |
| D2 | Woman; Man; Non-binary; Self-describe; Prefer not to say |
| D3 | Baden-Württemberg; Bavaria; Berlin; Brandenburg; Bremen; Hamburg; Hesse; Lower Saxony; Mecklenburg-Western Pomerania; North Rhine-Westphalia; Rhineland-Palatinate; Saarland; Saxony; Saxony-Anhalt; Schleswig-Holstein; Thuringia; Outside Germany; Prefer not to say |
| D4 | Employed; Self-employed; Unemployed; Student or training; Retired; Homemaker or caregiver; Other; Prefer not to say |
| D5 | 1; 2; 3; 4; 5; 6 or more; Prefer not to say |
| D6 | Under €1,000; €1,000–under €2,000; €2,000–under €3,000; €3,000–under €4,000; €4,000–under €5,000; €5,000+; Don't know; Prefer not to say |

D2 Self-describe has an optional text field, distinct from required `Other (please specify)`. D4 asks for the main current employment status. D6 measures monthly household net income; format amounts with German separators in the UI. Sensitive questions remain answerable without disclosure through refusal options.

Each template/configuration entity receives its own immutable project-instance UUID on first save. Prevent repeated insertion of a fixed Standard Screener identity already in the project. Seeded Demographics cannot be individually copied; all saved IDs and labels must still pass project-wide uniqueness validation.

## Question Limits

- A project may contain a maximum of 10 countable custom questions.
- `Text Only` custom items do not count toward this limit.
- Standard Screener and Demographic questions do not count toward this limit.
- Initial Preview eligibility/activation and launch require at least five using the same countable-custom-question rule. Activated Preview access persists after later edits reduce the count.
- When the limit is reached, the library must disable new countable custom-question dragging and explain: `Question limit reached. A maximum of 10 custom questions is allowed.`

## Question Identity

Every saved question has two identities.

### Question ID

- Entered and editable by the user for Custom and Demographic questions
- Required
- Unique across the entire project
- Uniqueness comparison ignores surrounding whitespace and letter case

### Internal UUID

- Generated when the question is first saved
- Immutable and not shown in the normal user interface
- Used for logic references, responses, reporting, ordering, updates, and deletion
- A copied question receives a new UUID

Question Labels are also required and unique across the project, using the same whitespace and case-insensitive comparison. Standard Screener questions keep their fixed seed Question ID, Label, text, and configuration.

Answer options, Matrix rows, and Matrix columns must have their own immutable UUIDs. Logic references these stable identifiers rather than editable labels.

## Adding a Question

1. Expand a library accordion.
2. Drag a question card to a valid canvas section.
3. The destination section opens automatically if collapsed.
4. A new inline question editor is inserted at the drop position.
5. Configure the question and click `Save Question`.
6. A UUID is generated, the question becomes saved, and its drag handle becomes available.

Only one question may be added or edited at a time. While an add or edit is active:

- the question library is faded and disabled
- Edit, Copy, and Delete actions on all other cards are faded and disabled
- section and saved-question drag actions are disabled
- initial Draft Preview entry is unavailable; navigation to an already activated Preview requires the unsaved-editor confirmation

### Add State

An unsaved new question has a blue dotted border and a `Save Question` action.

## Saved Question Cards

Saved question cards can expand and collapse independently.

### Collapsed Card

Shows:

- left-side drag handle
- Question ID and Question Label
- question type
- right-side `Edit`, `Copy`, and `Delete` actions

### Expanded Card

Shows the inline editor, type-specific configuration, and inline Logic area where applicable.

Question type is fixed after creation. Custom and Demographic question IDs, labels, text, and supported configuration fields remain editable. Standard Screener questions remain non-editable.

## Editing a Question

1. Click `Edit` on a saved question.
2. The card expands into its inline editor.
3. Update the required fields and click `Update Question`.
4. Validate fields, identity uniqueness, and affected logic.
5. Persist the update and return the card to its saved state.

### Update State

An existing question being edited has a teal dotted border and an `Update Question` action.

Changing a Question ID or Question Label must not break logic because logic references UUIDs internally.

## Question Configuration

### Common Fields

Custom and Demographic questions support:

- Question ID
- Question Label
- Question Text where the item collects a response
- optional Helper Text
- inline Logic after the question is saved

Text Only has content/instructions instead of a response prompt.

Every response question is mandatory. A respondent cannot use `Next` until they provide a valid response. Text Only is the only question type without a response requirement. Standard Screener questions remain prebuilt and non-editable after being added.

### Type-Specific Fields and Validation

| Type | Editable configuration | Validation |
| --- | --- | --- |
| Text Only | content / introduction text | content is required |
| Single Choice | answer options; radio or rating-scale display; rating endpoints; Other option | at least 2 unique options |
| Multiple Choice | answer options; minimum and maximum selection limits; Other option | at least 2 unique options; minimum is at least 1; maximum cannot be lower than minimum or exceed the option count; exclusive choices must not make validation impossible |
| Open Text | minimum and maximum character limits; placeholder text | minimum is at least 1; maximum must be greater than or equal to minimum |
| Matrix | row statements; column scale options; one answer per row | at least 2 unique rows and 2 unique columns |
| Drag & Drop Ranking | items to rank | at least 2 unique items; response contains every item exactly once with unique ranks 1 through N |

### Other Option

Single Choice and Multiple Choice questions can include `Other (please specify)` as a configurable answer option.

When selected, require non-whitespace specification text before Next. Deselecting the option clears its text. The seeded D2 optional self-description is a distinct configuration. Ranking must support keyboard reordering and explicit confirmation of the initial order; an untouched initial ordering must not silently become an answer. Matrix requires one valid answer for every row.

### Unsaved Editor Navigation

Confirm before discarding an unfinished add/edit card through application navigation, including an already activated Preview link. Cancel keeps entered values. Use the browser native warning for refresh/tab close where supported. Revision conflicts retain entered values and offer reload/reconciliation rather than overwriting another tab.

## Question Movement

### Saved Question Reordering

- Only saved questions can be dragged.
- Questions can be reordered within their current section.
- If S6 is present, keep it first in Screener; its identity remains S6 regardless of position.

### Moving Between Sections

- Custom questions may move between Screener, Questions, and Demographics.
- Standard Screener questions remain in Screener.
- Standard Demographic questions remain in Demographics.

When a custom question enters Screener, prompt the user to add termination logic. When a custom question with termination logic leaves Screener, show confirmation that termination logic will be removed. If confirmed, remove the termination rules before moving the question.

## Copy Question

`Copy` is available only for saved Custom questions in editable projects. Standard Screener and seeded Demographic questions cannot be copied individually. Custom response questions can be copied only below ten countable custom questions. Custom Text Only items can be copied even at ten because they do not count. A Custom question remains Custom when placed in Screener or Demographics; origin, not section, determines copy eligibility. Whole-project copying still includes all seeded questions and remaps the complete questionnaire's logic.

Clicking Copy opens a `Copy Question` modal.

The modal contains:

- Question ID, required and unique
- Question Label, required, prefilled as `Existing question label (Copy)`, and unique
- `Copy Question` action

On successful validation:

1. Create a new question directly below the original in the same section.
2. Copy the question type and configuration.
3. Assign new immutable UUIDs to the copied question and its configuration entities.
4. Do not copy any If, Skip If, or Terminate logic. Configure logic explicitly on the new question.

Show these inline modal errors when relevant:

- `A question with this ID already exists.`
- `A question with this label already exists.`

## Delete Question

`Delete` removes only the project instance. It never deletes the corresponding prebuilt library template.

Before deletion:

- show a confirmation dialog
- identify any If, Skip If, or Terminate logic affected by deletion
- explain that affected logic will be removed or must be repaired

After confirmation:

- remove the question
- remove or invalidate affected logic safely
- refresh ordering and counts
- restore library availability if the countable custom-question limit is no longer reached

## Survey Logic

Logic is configured inline within an expanded, saved question card.

Supported V1 rule types:

| Rule | Behavior | Availability |
| --- | --- | --- |
| If | conditionally show a question when an answer condition is met | applicable response questions |
| Skip If | jump the respondent to a selected later question when an answer condition is met | applicable response questions |
| Terminate | end the survey when an answer condition is met | Screener only |

Logic must use question and option UUIDs internally. The interface may display Question IDs and labels for readability.

Supported conditions are:

| Source type | Conditions |
| --- | --- |
| Single Choice | `Is`, `Is not` |
| Multiple Choice | `Selected`, `Not selected` |
| Open Text | `Is answered`, `Is not answered` |
| Matrix | `Row is`, `Row is not` |
| Drag & Drop Ranking | `Item rank is`, `Item rank is less than`, `Item rank is greater than` |
| Text Only | No logic condition |

### Evaluation Contract

- Each question supports one optional If expression and an explicitly ordered list of Skip If and Terminate rules, subject to its origin/type restrictions.
- Each expression/rule selects `All conditions` (AND) or `Any condition` (OR). At least one condition is required; no nested groups in V1.
- If is evaluated before displaying its question and references earlier questions only. No If expression means visible.
- Skip If and Terminate are evaluated after a valid answer and clicking Next. They may reference the current or earlier questions. Skip targets must be later questions; Terminate remains Screener-only.
- Evaluation order is: validate answer, evaluate Terminate rules, evaluate Skip If rules, then find the next eligible item. A matching termination takes precedence over every skip. For competing skips, the first matching rule in the displayed order wins.
- On reaching a skip destination, evaluate its If expression. If hidden, continue forward to the next visible item. Do not execute outgoing rules on questions that were not presented and answered. If no eligible item remains, validate the completed route and submit.
- A missing source answer makes ordinary comparisons false, including negative comparisons (`Is not`, `Not selected`, and `Row is not`). Only `Is not answered` explicitly matches a missing answer where that condition is supported.
- Resolve order using the complete current section/question sequence. No future-answer dependencies or backward targets are allowed.

Validate logic after every save, update, copy, question move, section reorder, or delete. Broken logic blocks initial Preview entry, activation, running, and launch until repaired. It does not remove access to an already activated Preview page, which instead shows a repair message. Changes that remove or alter routing follow the test-response confirmation/reset rules in Survey Preview.

## Project Status Rules

- Draft and Preview projects can be edited.
- Live and Closed projects are read-only in the Survey Designer and Project Details.
- Read-only projects may be viewed but cannot add, edit, copy, delete, reorder, or change logic.

## Persistence and Technical Rules

- Use Angular CDK drag and drop.
- Use Angular Material for accordion panels, dialogs, form controls, tooltips, and accessible feedback where appropriate.
- Use Angular reactive forms with strict TypeScript.
- Keep business rules in services and focused state handling, not in components.
- Use RxJS for asynchronous API flows.
- Use NgRx only for meaningful shared designer/project state, not every local form field.
- Keep an InsightForge questionnaire domain model in Angular and map it to supported Formbricks survey fields at the server adapter boundary.
- Verify every question type, validation rule, stable ID, reorder operation, and logic rule in the Formbricks compatibility proof of concept before implementation is considered supported.
- Components must not depend on Mock Backend, JSON seed data, LocalStorage, Formbricks SDK types, or provider credentials. Persistence remains behind feature and API services.
- Support loading, error, empty, disabled, and validation states.

## Key States

- Empty project canvas
- Collapsed and expanded canvas section
- Collapsed and expanded saved question
- Adding question
- Editing question
- Copy modal
- Deletion confirmation
- Logic validation error
- Five-question Preview Survey threshold not met
- Ten-question countable custom-question limit reached
- Read-only Live or Closed project
- API loading, provider validation failure, network failure, and retry
- Response-data confirmation for a structural question change or logic change

## Navigation Flow

`Home` -> `Project Details` -> `Survey Designer` -> `Preview Survey`

The user may enter Survey Designer directly through `Open Designer` from Home.
