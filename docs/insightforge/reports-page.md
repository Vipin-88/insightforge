# InsightForge Reports Page

## Purpose

The Reports page presents survey results from submitted responses. It gives project owners a clear market-research view of each reportable question through Highcharts visualizations and accessible table views.

## Page Goal

Allow a user to understand results question by question without filters, crosstabs, or a separate global export workflow.

## Scope Boundaries

- Use Highcharts only for charts and chart export actions
- No filters
- No crosstabs
- No separate page-level export action
- No accordions
- No AI analysis
- No report result for Text Only items

## Entry and Availability

`View Report` becomes available after a survey is activated for testing and remains available after the survey is launched.

- Activated testing reports use submitted testing responses.
- Live reports use completed live responses after launch. Saving an individual answer on Next does not make an incomplete attempt eligible.
- Reset Data and Launch Survey clear testing response data, returning Reports to its empty state until new eligible responses are submitted.

## Layout

The page is a single scrolling report in survey sequence.

Each reportable question appears openly on the page. Do not use collapsible accordions.

### Report Item Structure

Each question result includes:

- Question ID and Question Label
- visible response base, for example `Base: n=42`
- Chart/Table view switch icon buttons
- Highcharts export control when Chart view is selected
- selected chart or table
- full question text directly below the chart or table

Text Only items are omitted from report results because they do not collect response data.

## Response Base Rules

- Each chart and table must display its own `Base: n=` value.
- The base counts only eligible respondents who reached that question.
- Respondents skipped by logic are excluded from that question's base.
- Screener-terminated partial responses are excluded from Reports.
- Missing or invalid response data must not be included in the base.
- Include only completed, non-terminated attempts that passed eligible-route validation at submission. Duplicate completion retries count once. In-progress answers never appear in charts, tables, or bases.
- When a question has been structurally updated during Preview testing, include only answers matching that question's current revision.
- A structural change without routing effects invalidates only that question's answers. If the same change alters/removes logic, the confirmed full-project test-response reset takes precedence. Cancelled changes leave Reports unchanged.
- When an earlier answer changes during an in-progress test, newly hidden/bypassed answers are removed before completion and cannot contribute to later report bases. Previously submitted responses are not rewritten by that attempt's navigation.

## Chart and Table Toggle

### Default View

Every reportable item opens in Chart view by default.

### Toggle Behavior

- Use accessible icon buttons with tooltips and labels: `Show chart view` and `Show table view`.
- The toggle changes only its own question result; it does not affect other items.
- Preserve the selected view while the user remains on the page.

## Reporting by Question Type

### Text Only

- No chart
- No table
- Omit from report results

### Single Choice

For nominal choices, use a horizontal bar chart sorted by response percentage or count.

For rating-scale display, use an ordered column chart so the scale is read naturally from low to high.

Table columns:

- Answer option
- Response count
- Percentage

### Multiple Choice

Use a descending horizontal bar chart.

- Percentage is calculated from respondents, not total selections.
- The displayed percentages may exceed 100% in total because respondents can select more than one option.

Table columns:

- Answer option
- Response count
- Percentage of respondents

### Open Text

Use a horizontal bar chart of the most frequently mentioned terms.

- Calculate term frequency locally with deterministic text processing and a configurable stop-word list.
- Do not use AI or semantic interpretation.
- The chart is an exploratory summary; the verbatim table remains the authoritative result.

Table columns:

- Response number
- Verbatim response

### Matrix

Use a 100% stacked horizontal Likert bar chart for each statement row.

- Each row represents one Matrix statement.
- Each stack segment represents a response-scale option.
- Use a consistent ordered scale and accessible segment labels.

Table columns:

- Statement
- Response-scale option
- Response count
- Percentage

### Drag & Drop Ranking

Use a horizontal bar chart of average rank, sorted with rank `1` as best.

- Clearly label the scale so lower average rank is understood as better.
- Include first-place count in the tooltip.

Table columns:

- Item
- Average rank
- First-place count
- Rank distribution

## Highcharts Rules

- Use Highcharts for all visual charts on this page.
- Each chart must have its own Highcharts export control.
- Configure meaningful chart titles, axis labels, tooltips, legends, and color contrast.
- Use responsive chart sizing for desktop and mobile layouts.
- Do not use Highcharts to render tables.

## Empty, Loading, and Error States

### Empty Report

Show when no eligible responses are available.

Suggested content:

- `No response data yet.`
- Explain that responses submitted during activated testing or through the live Survey Link will appear here.

### Loading

Show while report data is retrieved through the Reports API.

- Use a page loading state or per-result skeletons.
- Avoid briefly rendering stale data for another project.

### Error

Show a clear failure message and retry action if report retrieval or aggregation fails.

## Data and Persistence Rules

- The page uses provider-neutral InsightForge Reports API contracts.
- The server-side Formbricks adapter retrieves and paginates responses, then maps them to the stable InsightForge report model.
- Treatment of completed, partial, abandoned, and terminated responses must be verified against supported Formbricks response statuses during the compatibility proof of concept.
- Submitted responses remain behind API and data-access services; Angular components do not consume raw Formbricks response payloads.
- Components must not depend on Mock Backend, JSON seed data, LocalStorage, provider SDK types, or provider credentials.
- All aggregation uses immutable question, option, row, and column UUIDs
- Editing Question ID or Question Label must not break response/report association

## Technical Rules

- Use strict TypeScript
- Keep aggregation and chart-option creation in services, selectors, or dedicated adapters rather than components
- Use RxJS for API flows
- Use NgRx only for meaningful shared report/project state
- Use Angular Material for standard controls, feedback, and accessible tooltips
- Support keyboard access to the Chart/Table toggle and chart export control

## Navigation Flow

`Survey Preview` -> `View Report` -> `Reports`

Reports remain accessible for activated testing surveys and Live surveys.

Closed projects also retain read-only access to Reports.
