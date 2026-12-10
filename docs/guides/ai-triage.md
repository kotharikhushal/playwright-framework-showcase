# AI triage of failed tests

After a run, `framework/reporters/ai-triage.reporter.ts` writes `triage-report/triage.md` (and `triage.json`) with a category, likely cause and suggested action for each failed test. In CI the same table is added to the job summary. It only suggests: it never changes a result and never fails the run.

## How it works

1. The reporter collects tests that failed on their final attempt (known-defect tests and flaky passes are ignored).
2. For each failure (at most `AI_TRIAGE_MAX`, default 10, two at a time) it builds a small input: title, tags, the error, and the last attached requests and responses.
3. `redact()` removes tokens, cookies, passwords and email addresses and trims the size **before** anything leaves the machine.
4. A provider answers. Categories: `product-bug`, `test-bug`, `environment`, `data`, `flaky`.
5. If the model is unreachable or answers badly, the rule-based provider answers instead and the report says so.

## Providers

| Provider         | When                                              | Needs                                                                               |
| ---------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `mock` (default) | Always available, also the fallback               | Nothing                                                                             |
| `ollama`         | `AI_TRIAGE_PROVIDER=ollama` and `AI_BASE_URL` set | A reachable Ollama server, optionally behind a reverse proxy that checks an API key |

The model's answer is requested as JSON that matches a schema and is validated with zod, so a rambling answer is rejected and the rules are used.

## Running it with a model

```bash
export AI_TRIAGE_PROVIDER=ollama
export AI_BASE_URL=https://your-ollama-host
export AI_MODEL=gemma4:12b
export AI_API_KEY=...            # keep it in .env (ignored by git) or a CI secret
export AI_AUTH_HEADER=Authorization   # the header your proxy reads
export AI_AUTH_SCHEME=Bearer          # empty to send the key as is
npm run demo:triage
```

## Try it

`npm run demo:triage` runs three deliberate failures (service down, wrong status, missing locator) and writes the report. `npm run test:unit` covers redaction, the rules, the fallback and the key header.

## Traps

- Failure text can contain secrets. Never send anything that has not passed through `redact()`.
- A small model can be confidently wrong. The table says "suggestions only", and `confidence` is shown.
- Use a self-hosted model for work data. Never send real company failures to a public service.

## First check

Run `npm run ai:check` before the first real run. It calls `/api/tags` with your key, lists the models on the server and says whether `AI_MODEL` exists. A 404 from `/api/chat` usually means the model tag is wrong.

`AI_API_STYLE=openai` switches to `/v1/chat/completions`, which most AI gateways with virtual keys expose. `ai:check` tries both and tells you which one answers.
