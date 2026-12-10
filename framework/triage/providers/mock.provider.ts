import { FailureInput, TriageProvider, TriageResult } from '../types';

/**
 * Rule-based triage. It is the default, needs no network, and is also the fallback when a
 * model is unreachable, so a report is always produced.
 */
export class MockProvider implements TriageProvider {
  readonly name = 'mock (rules)';

  async triage(input: FailureInput): Promise<TriageResult> {
    const text = `${input.error}\n${input.evidence.map((e) => e.body).join('\n')}`;

    if (/ECONNREFUSED|ENOTFOUND|ETIMEDOUT|net::ERR|socket hang up|50[234]\b/i.test(text)) {
      return {
        category: 'environment',
        likelyCause: 'The service or network was not reachable during the run.',
        suggestedAction:
          'Check the environment health, then re-run. Raise it with the owning team if it repeats.',
        confidence: 'medium',
      };
    }
    if (/locator|strict mode violation|waiting for|element is not|getBy/i.test(text)) {
      return {
        category: 'test-bug',
        likelyCause: 'A selector did not match, or matched more than one element.',
        suggestedAction:
          'Open the trace, confirm the page changed, and update the page object locator.',
        confidence: 'medium',
      };
    }
    if (/Timeout \d+ms exceeded/i.test(text)) {
      return {
        category: 'flaky',
        likelyCause: 'An operation exceeded its timeout without a clear assertion failure.',
        suggestedAction:
          'Re-run with --repeat-each 5. If it is intermittent, replace any wait with a poll.',
        confidence: 'low',
      };
    }
    if (/Expected: \d{3}|status/i.test(text) && /Received: \d{3}/i.test(text)) {
      return {
        category: 'product-bug',
        likelyCause: 'The service answered with a different status than the documented behaviour.',
        suggestedAction:
          'Compare the attached request and response with the story, then raise a defect.',
        confidence: 'medium',
      };
    }
    if (/not found|404|duplicate|already exists/i.test(text)) {
      return {
        category: 'data',
        likelyCause: 'The record the test expected was missing or clashed with another run.',
        suggestedAction:
          'Check that the test creates its own PW-prefixed data and does not share records.',
        confidence: 'low',
      };
    }
    return {
      category: 'product-bug',
      likelyCause: 'An assertion failed and no environment or selector signal was found.',
      suggestedAction: 'Read the first failing assertion and its attached request and response.',
      confidence: 'low',
    };
  }
}
