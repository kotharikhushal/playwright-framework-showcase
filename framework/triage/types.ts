import { z } from 'zod';

export const CATEGORIES = ['product-bug', 'test-bug', 'environment', 'data', 'flaky'] as const;

/** What a provider must return for one failed test. */
export const triageResultSchema = z.object({
  category: z.enum(CATEGORIES),
  likelyCause: z.string().min(1),
  suggestedAction: z.string().min(1),
  confidence: z.enum(['low', 'medium', 'high']),
});

export type TriageResult = z.infer<typeof triageResultSchema>;

/** Everything a provider sees about a failure. Already redacted: no tokens, cookies or passwords. */
export type FailureInput = {
  title: string;
  project: string;
  file: string;
  tags: string[];
  error: string;
  evidence: { name: string; body: string }[];
};

export interface TriageProvider {
  readonly name: string;
  triage(input: FailureInput): Promise<TriageResult>;
}
