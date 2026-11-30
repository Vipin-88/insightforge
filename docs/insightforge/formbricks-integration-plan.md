# Formbricks Integration Plan

This documentation milestone plans the migration from the browser-local mock backend to supported Formbricks capabilities. Angular will call a secure InsightForge server-side API; it will not expose the Formbricks management key.

## Confirmed Direction

- Formbricks is the planned system for surveys and responses.
- InsightForge owner authentication remains a separate concern.
- The custom public survey route is preferred but must pass a compatibility proof of concept.
- Mock runtime code is removed only after each real replacement is verified.

## Decision Gates

| Decision | Required before |
| --- | --- |
| Formbricks Cloud or self-hosted | Compatibility proof of concept |
| Owner authentication provider | Replacing mock login |
| Server-side runtime and hosting | Production API integration |
| Custom public UI or Formbricks hosted/embed | Building respondent flow |
| InsightForge metadata storage | Finalizing data contracts |

## Phase 1: Compatibility Proof of Concept

Use a disposable Formbricks workspace and survey. Confirm the official API version and then test:

1. Create, list, retrieve, update, publish, close, and retire a survey.
2. Map Text Only, Single Choice, Multiple Choice, Open Text, Matrix, and Drag & Drop Ranking.
3. Map required rules, option limits, ordering, conditional display, skip, and termination.
4. Identify fields that require transformation or InsightForge-owned metadata.
5. Complete and resume a public response without exposing a management key.
6. Determine how partial responses affect the monthly response quota.
7. Retrieve paginated responses and map every planned report.
8. Record validation, authorization, rate-limit, and provider-unavailable errors.

Do not start broad mock removal until unsupported features have an agreed fallback.

## Phase 2: Stable API Boundary

Define provider-neutral InsightForge endpoints for authentication, questionnaire management, preview/publish, public participation, and reports. The server adapter translates them to supported Formbricks contracts. Angular models must not import provider SDK types.

## Phase 3: Incremental Replacement

Replace and verify one complete flow at a time:

1. Real owner authentication.
2. Home questionnaire list and creation.
3. Designer load and save.
4. Preview validation and publishing.
5. Public survey participation.
6. Reports from Formbricks responses.

Verify loading, empty, success, validation, unauthorized, network failure, and retry states for every flow.

## Phase 4: Remove Mock Infrastructure

After all features use the real API boundary:

- remove the mock-backend folder and seed JSON;
- remove mock persistence and migrations;
- remove `USE_MOCK_BACKEND` and real/mock branching;
- remove predefined credentials and mock tokens;
- remove obsolete response-envelope assumptions;
- retain focused HTTP test doubles only inside automated tests.

## Definition of Done

- No runtime feature imports or calls the mock backend.
- Business data does not depend on local storage.
- No Formbricks management secret reaches browser files, storage, or requests.
- Deep links reload from the API.
- A survey can be designed, published, completed on another device, and reported.
- Owner authentication and public response access are correctly separated.
- Documentation matches implemented contracts.

## References

- [Formbricks API documentation](https://formbricks.com/docs/api)
- [Formbricks integrations](https://formbricks.com/integrations)
- [Formbricks pricing](https://formbricks.com/pricing)

Provider documentation and pricing can change. Recheck them at implementation and release time.
