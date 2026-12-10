# CLAUDE.md

Guidance for AI agents working in this repository. It mirrors the working agreement used on real projects.

## Writing tests

- Read `docs/README.md` first; update or add a guide for your area when you finish.
- Keep the number of tests low and coverage high: merge scenarios that share a setup, drive variations from a list of cases, use a `test.step` per acceptance criterion.
- Every test has its own inline `annotation` and `tag`. Never share them through a constant or helper.
- Put a `// TEST` comment above each test saying what it proves. Group stories with `// EPIC`, `// FEATURE`, `// STORY` comments.
- Use `softAssert` so one run reports every failure; use `assert` only when the test cannot continue. Messages say what should be true and name the ids involved.
- Log with `logger`, never `console`.
- API calls go through `lib/helpers`, so requests and responses are attached to the test. Test data comes from `lib/datafactory`.
- Create fresh data in every run, prefixed with `PW`, and register it with `testDataManager` so it is removed afterwards.
- Tests run in parallel against shared systems: each test owns its data and checks only its own records. No fixed sleeps; poll with `assertPoll`.
- For a known defect keep the assertion on the correct behaviour and add a `BUG` annotation. Do not weaken the check.
- Before committing run `npm run lint`, `npm run typecheck` and the new tests with `--retries 0`.
