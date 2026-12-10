# Playwright Framework Showcase

A clean-room Playwright and TypeScript framework that shows how I structure test automation: fixtures, page objects, typed API helpers, data factories with automatic cleanup, soft and hard assertions, tagging for traceability, sharded CI with a smoke gate, and a secret scan.

Everything here is written from scratch against public targets (the [restful-booker](https://restful-booker.herokuapp.com) API, mirrored by a local mock, and the [Sauce Demo](https://www.saucedemo.com) shop). It contains no employer code or data.

## What it demonstrates

| Idea                                                                 | Where                                                  |
| -------------------------------------------------------------------- | ------------------------------------------------------ |
| Fixtures that wire the API client, data manager and pages            | `lib/fixtures`                                         |
| Every API call attached to the test report                           | `lib/helpers/booker-api.helper.ts`                     |
| Fresh, prefixed data and guaranteed cleanup                          | `lib/datafactory`, `lib/fixtures/test-data-manager.ts` |
| Soft assertions that report every failure, hard assertions that stop | `framework/utils/assertions.util.ts`                   |
| EPIC / FEATURE / STORY tags and annotations on every test            | `tests/`                                               |
| Page objects with no assertions in them                              | `lib/pages`                                            |
| Lint, typecheck, secret scan, API tests, smoke gate, 3-way sharding  | `.github/workflows/ci.yml`                             |
| Working agreement for people and AI agents                           | `CLAUDE.md`, `docs/`                                   |

## Quick start

```
npm ci
cp .env.example .env
npm run mock &
API_BASE_URL=http://localhost:3001 npm run test:api
npx playwright install chromium
npm run test:e2e
```

## Roadmap

Messaging helpers (Kafka and a queue, on local Docker), a custom AI triage reporter that groups failures by root cause and ranks flaky tests (mock model by default, a self-hosted model optionally), and a separate k6 performance repo.

## Licence

MIT
