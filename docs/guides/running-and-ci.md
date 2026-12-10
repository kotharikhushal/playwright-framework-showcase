# Running and CI

## Locally

```
npm ci
cp .env.example .env
npm run mock            # local booking API on port 3001
API_BASE_URL=http://localhost:3001 npm run test:api
npx playwright install chromium
npm run test:e2e        # uses the public demo shop
```

## CI (GitHub Actions)

1. **static**: lint, typecheck, gitleaks secret scan.
2. **api**: API tests against the local mock.
3. **smoke**: tests tagged `@Smoke` on the public demo shop; a failure blocks the rest.
4. **regression**: all tests sharded across 3 jobs; HTML reports are uploaded as artifacts.

## Notes

- The public demo sites are shared and can be slow or reset. The API tests run against the mock in CI for that reason; point `API_BASE_URL` at the public restful-booker service to check the real thing.

## Merged report and publishing

Each regression shard writes a blob report (`PW_BLOB=1`). The `report` job merges the three into one HTML report and uploads it as the `test-report` artifact. To publish it on GitHub Pages: enable Pages with the "GitHub Actions" source (needs a public repository on the free plan) and set the repository variable `PUBLISH_REPORT` to `true`. Without that variable the publish job is skipped.
