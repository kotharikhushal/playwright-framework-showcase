import { logger } from '../../lib/helpers/logger';
import { MockProvider } from './providers/mock.provider';
import { OpenAiCompatibleProvider } from './providers/openai.provider';
import { OllamaProvider } from './providers/ollama.provider';
import { FailureInput, TriageProvider, TriageResult } from './types';

/** Chooses a provider from the environment. The mock is the default. */
export function providerFromEnv(env: NodeJS.ProcessEnv = process.env): TriageProvider {
  if ((env.AI_TRIAGE_PROVIDER ?? 'mock') === 'ollama' && env.AI_BASE_URL) {
    const options = {
      baseUrl: env.AI_BASE_URL,
      model: env.AI_MODEL ?? 'gemma4:12b',
      apiKey: env.AI_API_KEY,
      authHeader: env.AI_AUTH_HEADER,
      authScheme: env.AI_AUTH_SCHEME,
    };
    // AI_API_STYLE: "ollama" (native /api/chat, default) or "openai" (/v1/chat/completions,
    // what most AI gateways with virtual keys expose).
    return env.AI_API_STYLE === 'openai'
      ? new OpenAiCompatibleProvider(options)
      : new OllamaProvider(options);
  }
  return new MockProvider();
}

export type TriageOutcome = TriageResult & { source: string; note?: string };

/** Triage never fails a run: if the model is unreachable or answers badly, rules take over. */
export async function triageWithFallback(
  provider: TriageProvider,
  input: FailureInput,
): Promise<TriageOutcome> {
  try {
    return { ...(await provider.triage(input)), source: provider.name };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    logger.warn(`Triage provider ${provider.name} failed (${reason}); using rules instead`);
    const fallback = await new MockProvider().triage(input);
    return { ...fallback, source: 'mock (rules)', note: `${provider.name} unavailable: ${reason}` };
  }
}
