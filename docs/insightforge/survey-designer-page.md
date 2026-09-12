# InsightForge Survey Designer Page

## Purpose

The Survey Designer is the core InsightForge workspace. It lets users build a survey from approved question types and seeded questions, organize content into fixed survey sections, configure logic, and continue to Survey Preview.

There is no separate Create Survey page. A project owns one survey, which is designed here.

## Page Goal

Allow a user to create, edit, order, copy, delete, and configure survey questions while protecting valid survey structure and logic.

## Scope Boundaries

- The page uses production-style Survey Designer API contracts.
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

- It is visible only after at least five countable custom questions are saved.
- It opens Survey Preview for the current project.
- It must not be available while a question is being added or edited, or while the designer contains invalid logic.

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
| S5 | Category usage | How often do you purchase or use products in this category? |
| S6 | Participation consent | Do you agree to take part in this research survey? |

Standard Screener questions are not editable after they are added. Users may add or delete them from Screener.

### Demographics

Demographic cards are prebuilt and can be added only to the Demographics section.

Each card has the same display pattern as Standard Screener cards.

Initial seed questions:

| ID | Label | Question |
| --- | --- | --- |
| D1 | Age group | Which age group do you belong to? |
| D2 | Gender | Which gender do you identify with? |
| D3 | Federal state | In which German federal state do you live? |
| D4 | Employment status | What is your current employment status? |
| D5 | Household size | Including yourself, how many people live in your household? |
| D6 | Household income | What is your approximate monthly household net income? |

Sensitive demographic questions must include `Prefer not to say` where appropriate.

## Question Limits

- A project may contain a maximum of 10 countable custom questions.
- `Text Only` custom items do not count toward this limit.
- Standard Screener and Demographic questions do not count toward this limit.
- The five-question Preview Survey threshold uses the same countable-custom-question rule.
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
- Preview Survey is unavailable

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
| Multiple Choice | answer options; minimum and maximum selection limits; Other option | at least 2 unique options; minimum is at least 1; maximum cannot be lower than minimum |
| Open Text | minimum and maximum character limits; placeholder text | minimum is at least 1; maximum must be greater than or equal to minimum |
| Matrix | row statements; column scale options; one answer per row | at least 2 unique rows and 2 unique columns |
| Drag & Drop Ranking | items to rank | at least 2 unique items |

### Other Option

Single Choice and Multiple Choice questions can include `Other (please specify)` as a configurable answer option.

## Question Movement

### Saved Question Reordering

- Only saved questions can be dragged.
- Questions can be reordered within their current section.

### Moving Between Sections

- Custom questions may move between Screener, Questions, and Demographics.
- Standard Screener questions remain in Screener.
- Standard Demographic questions remain in Demographics.

When a custom question enters Screener, prompt the user to add termination logic. When a custom question with termination logic leaves Screener, show confirmation that termination logic will be removed. If confirmed, remove the termination rules before moving the question.

## Copy Question

`Copy` is available only for saved Custom and Demographic questions while below the countable custom-question limit. Standard Screener questions cannot be copied because they are prebuilt, non-editable, and have fixed Question IDs. Users can add or delete Standard Screener questions instead.

Clicking Copy opens a `Copy Question` modal.

The modal contains:

- Question ID, required and unique
- Question Label, required, prefilled as `Existing question label (Copy)`, and unique
- `Copy Question` action

On successful validation:

1. Create a new question directly below the original in the same section.
2. Copy the question type and configuration.
3. Assign new immutable UUIDs to the copied question and its configuration entities.
4. Do not copy termination logic.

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

Logic can reference only an earlier question and can target only a later question. This prevents backward routing and logic loops. Terminate remains available only for Screener questions.

Validate logic after every save, update, copy, move, or delete. Broken logic must block Preview Survey until repaired.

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
- Mock API services simulate realistic network latency.
- Components must not depend on Mock Backend, JSON seed data, or LocalStorage. Persistence remains behind API services.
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
- Mock API loading and failure
- Response-data confirmation for a structural question change or logic change

## Navigation Flow

`Home` -> `Project Details` -> `Survey Designer` -> `Preview Survey`

The user may enter Survey Designer directly through `Open Designer` from Home.
