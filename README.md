# Playwright Framework Showcase

[![CI](https://github.com/kotharikhushal/playwright-framework-showcase/actions/workflows/ci.yml/badge.svg)](https://github.com/kotharikhushal/playwright-framework-showcase/actions/workflows/ci.yml)
![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2ead33)
![Licence](https://img.shields.io/badge/licence-MIT-blue)

A clean-room Playwright and TypeScript framework that shows how I structure test automation for a team: typed fixtures and API helpers, data that cleans up after itself, traceable tags, sharded CI with a smoke gate, and an AI step that explains failures.

It is written from scratch against public targets (the [restful-booker](https://restful-booker.herokuapp.com) API, mirrored by a local mock, and the [Sauce Demo](https://www.saucedemo.com) shop). It contains no employer code, data or hostnames.

## How it fits together

```mermaid
flowchart LR
  spec["Spec files<br/>tests/api, tests/e2e"] --> fx["Fixtures<br/>api, authedApi, pages,<br/>testDataManager"]
  fx --> api["BookerApi helper<br/>attaches request and response"]
  fx --> pom["Page objects<br/>no assertions"]
  spec --> fac["Data factories<br/>PW-prefixed, fresh each run"]
  fx --> tdm["TestDataManager<br/>cleans up even on failure"]
  api --> sut[("System under test<br/>mock API or public API")]
  pom --> ui[("Sauce Demo")]
  spec --> assert["softAssert, assert, assertPoll"]
  run["Test run"] --> rep["AI triage reporter"]
  rep --> red["Redaction"] --> prov{"Provider"}
  prov -->|default| rules["Rules"]
  prov -->|optional| llm["Self-hosted model"]
  llm -.->|unreachable or invalid| rules
  rep --> md["triage-report/triage.md<br/>and CI job summary"]
```

```mermaid
flowchart LR
  A["Lint, typecheck,<br/>secret scan"] --> B["API tests<br/>(local mock)"] --> C["Smoke gate<br/>(UI, @Smoke)"] --> D["Regression<br/>3 shards"] --> E["Merged HTML report<br/>and triage summary"]
```

## What it demonstrates

| Idea                                                                                      | Where                                                  |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Fixtures that wire the API client, data manager and pages                                 | `lib/fixtures`                                         |
| Every API call attached to the test report                                                | `lib/helpers/booker-api.helper.ts`                     |
| Fresh, prefixed data and guaranteed cleanup                                               | `lib/datafactory`, `lib/fixtures/test-data-manager.ts` |
| Soft assertions that report every failure, hard ones that stop, polling instead of sleeps | `framework/utils/assertions.util.ts`                   |
| Eventual consistency handled with polling; independent cases run in parallel              | `tests/api/booking-search.api.spec.ts`                 |
| Response contract checks with readable failures                                           | `lib/contracts/booking.contract.ts`                    |
| Known defects: correct assertion, `BUG` annotation, expected-fail until the fix           | `tests/api/booking.api.spec.ts` ("Negative price...")  |
| EPIC / FEATURE / STORY tags and annotations on every test                                 | `tests/`                                               |
| Page objects with no assertions in them                                                   | `lib/pages`                                            |
| AI failure triage with redaction, schema-checked answers and a rules fallback             | `framework/reporters`, `framework/triage`              |
| Unit tests for the framework's own tooling                                                | `tests/unit`                                           |
| Lint, typecheck, secret scan, API tests, smoke gate, sharding, merged report              | `.github/workflows/ci.yml`                             |
| Working agreement for people and AI agents                                                | `CLAUDE.md`, `docs/`                                   |

## AI triage of failures

After a run, the reporter writes a short note for each failed test: a category (product bug, test bug, environment, data, flaky), the likely cause, a suggested action and a confidence level. Failure text is redacted before it goes anywhere. By default a rule-based provider answers, so nothing needs a network or a key; a self-hosted model can be switched on with environment variables, and the rules take over if it is unreachable.

Sample output from three deliberate failures (`npm run demo:triage`), answered by a self-hosted `gemma4:12b` model:

| Test                                        | Category    | Likely cause                                                          | Confidence |
| ------------------------------------------- | ----------- | --------------------------------------------------------------------- | ---------- |
| Triage demo › Service is down               | environment | The service at 127.0.0.1:1 is not running or reachable.               | high       |
| Triage demo › Locator no longer matches     | test-bug    | The locator for the 'Submit' button is outdated or no longer matches. | high       |
| Triage demo › Status differs from the story | product-bug | The server returned a 500 instead of the expected 200.                | low        |

Details and setup: [docs/guides/ai-triage.md](docs/guides/ai-triage.md).

## Quick start

```bash
npm ci
cp .env.example .env          # nothing secret is needed for the public targets
npm run mock &                # local stand-in for the booking API
API_BASE_URL=http://localhost:3001 npm run test:api
npx playwright install chromium
npm run test:e2e              # Sauce Demo, public site
npm run test:unit             # tests of the triage tooling
npm run demo:triage           # three deliberate failures, then the triage report
```

Windows PowerShell: set the variable first with `$env:API_BASE_URL="http://localhost:3001"`.

## Design choices

- **Few tests, high coverage.** Scenarios that share a setup are merged and use one `test.step` per acceptance criterion; variations come from a list of cases.
- **Each test owns its data.** Tests run in parallel on shared systems, so every record is created fresh, prefixed `PW`, and removed afterwards.
- **No fixed sleeps.** Eventual consistency is handled by polling.
- **Never trust a model blindly.** Triage output is schema-checked, labelled as a suggestion, and never changes a test result.
- **A mock for CI.** The pipeline does not depend on a shared public service being up, except the single smoke gate on Sauce Demo.

## Not included

Messaging (Kafka, queues) helpers and performance tests are left out on purpose; performance work belongs in a separate k6 repository.

## Licence

MIT
