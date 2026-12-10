import { redact } from '../redact';
import { z } from 'zod';
import {
  CATEGORIES,
  FailureInput,
  TriageProvider,
  TriageResult,
  triageResultSchema,
} from '../types';

export type OllamaOptions = {
  baseUrl: string;
  model: string;
  apiKey?: string;
  /** Header that carries the key. Reverse proxies differ, so it is configurable. */
  authHeader?: string;
  /** Prefix before the key, for example "Bearer". Leave empty to send the key as is. */
  authScheme?: string;
  timeoutMs?: number;
};

export const SYSTEM_PROMPT = `You triage failed automated tests. Classify each failure as one of: ${CATEGORIES.join(', ')}.
- product-bug: the system under test behaved differently from its specification.
- test-bug: the test or its locators/data are wrong.
- environment: network, service or infrastructure was not available.
- data: missing, shared or clashing test data.
- flaky: intermittent, timing related.
Answer only with JSON: {"category","likelyCause","suggestedAction","confidence"} where confidence is low, medium or high.
Use only the evidence given. If it is not enough, say so and use confidence "low". Keep each sentence short.`;

/** Talks to an Ollama server, directly or through a reverse proxy that adds an API key. */
export class OllamaProvider implements TriageProvider {
  readonly name: string;

  constructor(private readonly options: OllamaOptions) {
    this.name = `ollama (${options.model})`;
  }

  async triage(input: FailureInput): Promise<TriageResult> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.options.apiKey) {
      const scheme = this.options.authScheme ?? 'Bearer';
      headers[this.options.authHeader ?? 'Authorization'] = scheme
        ? `${scheme} ${this.options.apiKey}`
        : this.options.apiKey;
    }

    const response = await fetch(`${this.options.baseUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(this.options.timeoutMs ?? 60_000),
      body: JSON.stringify({
        model: this.options.model,
        stream: false,
        format: z.toJSONSchema(triageResultSchema),
        options: { temperature: 0 },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: JSON.stringify(input) },
        ],
      }),
    });
    if (!response.ok) {
      const detail = redact(await response.text().catch(() => ''), 200);
      throw new Error(`Model server answered ${response.status}${detail ? `: ${detail}` : ''}`);
    }

    const data = (await response.json()) as { message?: { content?: string } };
    return triageResultSchema.parse(JSON.parse(data.message?.content ?? '{}'));
  }
}
