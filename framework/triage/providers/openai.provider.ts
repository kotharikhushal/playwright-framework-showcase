import { z } from 'zod';
import { redact } from '../redact';
import { FailureInput, TriageProvider, TriageResult, triageResultSchema } from '../types';
import { OllamaOptions, SYSTEM_PROMPT } from './ollama.provider';

/**
 * Talks to any OpenAI-compatible endpoint (`/v1/chat/completions`): AI gateways with virtual
 * keys, Ollama's own `/v1` layer, vLLM and so on.
 */
export class OpenAiCompatibleProvider implements TriageProvider {
  readonly name: string;

  constructor(private readonly options: OllamaOptions) {
    this.name = `openai-compatible (${options.model})`;
  }

  async triage(input: FailureInput): Promise<TriageResult> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.options.apiKey) {
      const scheme = this.options.authScheme ?? 'Bearer';
      headers[this.options.authHeader ?? 'Authorization'] = scheme
        ? `${scheme} ${this.options.apiKey}`
        : this.options.apiKey;
    }

    const response = await fetch(`${this.options.baseUrl.replace(/\/$/, '')}/v1/chat/completions`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(this.options.timeoutMs ?? 60_000),
      body: JSON.stringify({
        model: this.options.model,
        temperature: 0,
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'triage', schema: z.toJSONSchema(triageResultSchema), strict: true },
        },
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
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return triageResultSchema.parse(JSON.parse(data.choices?.[0]?.message?.content ?? '{}'));
  }
}
