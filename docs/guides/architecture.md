# Architecture

```
tests/        specs only (api, e2e)
lib/
  fixtures/   test.fixture.ts wires api client, test data manager, page objects
  helpers/    booker-api.helper.ts (every API call, attached to the test), logger.ts
  datafactory/ builders for valid data, with unique run prefix
  pages/      page objects (locators and actions, no assertions)
framework/
  utils/      assertions.util.ts (softAssert, assert, assertPoll)
mock-api/     local stand-in for the public booking API
```

- **Fixtures** give each test its own API client, data manager and pages. The data manager cleans up after the test, pass or fail.
- **Page objects** hold locators and actions; assertions stay in the spec.
- **Path aliases** (`@fixtures`, `@helpers`, `@factory`, `@pages`, `@utils`) keep imports short and stable.
- **Planned next:** messaging helpers (Kafka, queue) on local Docker, a custom AI triage reporter, and a small k6 example in its own repo.
