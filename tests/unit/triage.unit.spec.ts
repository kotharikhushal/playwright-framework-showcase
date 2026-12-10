import { test, expect } from '@playwright/test';
import { redact } from '../../framework/triage/redact';
import { MockProvider } from '../../framework/triage/providers/mock.provider';
import { OllamaProvider } from '../../framework/triage/providers/ollama.provider';
import { providerFromEnv, triageWithFallback } from '../../framework/triage/triage';
import { FailureInput } from '../../framework/triage/types';

const failure = (error: string, evidence: FailureInput['evidence'] = []): FailureInput => ({
  title: 'Booking API › Booking lifecycle',
  project: 'api',
  file: 'tests/api/booking.api.spec.ts',
  tags: ['@S1'],
  error,
  evidence,
});

test.describe('AI triage', { tag: ['@Unit'] }, () => {
  // TEST secrets and personal data never reach a model or a report
  test('Redaction removes secrets', () => {
    const text = redact(
      'Authorization: Bearer abc.def.ghi\nCookie: token=s3cret; a=b\n{"password":"hunter2","token":"xyz"} mail me@example.com',
    );
    for (const secret of ['abc.def.ghi', 's3cret', 'hunter2', 'xyz', 'me@example.com']) {
      expect(text, `"${secret}" must be removed`).not.toContain(secret);
    }
  });

  // TEST the rules give a sensible category for each kind of signal
  const cases: [string, string, string][] = [
    ['network error', 'connect ECONNREFUSED 127.0.0.1:3001', 'environment'],
    ['selector', 'locator.click: waiting for getByRole("button")', 'test-bug'],
    ['status mismatch', 'Expected: 200\nReceived: 500 status', 'product-bug'],
    ['timeout', 'Test timeout of 30000ms exceeded. Timeout 30000ms exceeded.', 'flaky'],
  ];
  for (const [name, error, category] of cases) {
    test(`Rules classify a ${name}`, async () => {
      expect((await new MockProvider().triage(failure(error))).category).toBe(category);
    });
  }

  // TEST an unreachable or misbehaving model falls back to the rules, and says so
  test('Falls back to rules when the model fails', async () => {
    const broken = new OllamaProvider({
      baseUrl: 'http://127.0.0.1:1',
      model: 'x',
      timeoutMs: 500,
    });
    const outcome = await triageWithFallback(broken, failure('connect ECONNREFUSED'));
    expect(outcome.source).toContain('mock');
    expect(outcome.note).toContain('unavailable');
  });

  // TEST the key goes in the header the proxy expects, and a good model answer is accepted
  test('Sends the key in the configured header', async () => {
    const original = globalThis.fetch;
    let seen: Headers | undefined;
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      seen = new Headers(init?.headers);
      const content = JSON.stringify({
        category: 'data',
        likelyCause: 'Shared record',
        suggestedAction: 'Use own data',
        confidence: 'high',
      });
      return new Response(JSON.stringify({ message: { content } }), { status: 200 });
    }) as typeof fetch;
    try {
      const provider = new OllamaProvider({
        baseUrl: 'http://proxy.test',
        model: 'm',
        apiKey: 'k-123',
        authHeader: 'X-Api-Key',
        authScheme: '',
      });
      const result = await provider.triage(failure('x'));
      expect(seen?.get('x-api-key')).toBe('k-123');
      expect(result.category).toBe('data');
    } finally {
      globalThis.fetch = original;
    }
  });

  // TEST the mock is the default, so a run never needs a network or a key
  test('Defaults to the mock provider', () => {
    expect(providerFromEnv({}).name).toContain('mock');
  });
});
