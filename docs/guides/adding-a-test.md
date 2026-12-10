# Adding a test

1. Pick the spec of the area: `tests/api/<area>.api.spec.ts` or `tests/e2e/<area>.e2e.spec.ts`.
2. Import `test` from `@fixtures/test.fixture`, never from `@playwright/test`, so fixtures are available.
3. Add `// TEST` above the test and give it its own `annotation` (EPIC, FEATURE, STORY) and `tag` (`@EP..`, `@FT..`, `@US..`, sprint, area).
4. Build data with a factory from `lib/datafactory`. Every record carries the `PW` prefix.
5. Register anything you create with `testDataManager` so it is removed even if the test fails.
6. Use one `test.step` per acceptance criterion and `softAssert` inside, so a failing run lists every problem.
7. Run it: `npm run test:api -- -g "<name>" --retries 0` (start `npm run mock` first, or point `API_BASE_URL` at a real service).
8. Run `npm run lint` and `npm run typecheck` before committing.

## Traps

- A fixed `waitForTimeout` hides a race. Poll with `assertPoll` instead.
- Do not share a tag constant between tests; a shared constant stops anyone changing one test's tags.

## Patterns added in session 2

- **Search and eventual consistency.** The mock's search index lags writes by `MOCK_INDEX_LAG_MS` (300 ms by default). Poll with `assertPoll`; never sleep. See `tests/api/booking-search.api.spec.ts`.
- **Data-driven cases in parallel.** Independent reads run together with `Promise.all`; the case list lives in `lib/helpers/spec.helper.ts` under a `//#region` named after the story.
- **Contract check.** `lib/contracts/booking.contract.ts` holds a zod schema; `contractProblems()` returns readable problems so a failure says which field changed.
- **Known defect.** Keep the assertion on the correct behaviour, add a `BUG` annotation and `@KnownBug`, and call `test.fail(condition, reason)` so CI stays green until the fix and then reports an unexpected pass. See "Negative price is rejected" (the mock accepts negative prices on purpose, BUG-1).
- **Parallel safety.** Each test creates its own `PW`-prefixed guest and searches only for that guest, so four workers (and `--repeat-each`) never collide.
