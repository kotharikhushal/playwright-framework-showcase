import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { logger } from '../../lib/helpers/logger';
import { redact } from '../triage/redact';
import { providerFromEnv, triageWithFallback, TriageOutcome } from '../triage/triage';
import { FailureInput } from '../triage/types';

type Failure = { test: TestCase; result: TestResult };
type Row = { input: FailureInput; outcome: TriageOutcome };

const MAX_FAILURES = Number(process.env.AI_TRIAGE_MAX ?? 10);
const CONCURRENCY = 2;

/**
 * Adds a short "why did it fail" note for each failed test, in triage-report/triage.md and
 * in the GitHub job summary. It runs after the tests, never changes a result, and never
 * fails the run.
 */
export default class AiTriageReporter implements Reporter {
  private readonly failures: Failure[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    // Only the final attempt of a test that ended unexpectedly counts as a failure.
    if (result.status === 'passed' || result.status === 'skipped') return;
    if (test.outcome() === 'expected' || test.outcome() === 'flaky') return;
    if (result.retry < test.retries) return;
    this.failures.push({ test, result });
  }

  async onEnd() {
    if (this.failures.length === 0) return;
    try {
      const provider = providerFromEnv();
      const selected = this.failures.slice(0, MAX_FAILURES);
      const rows: Row[] = new Array(selected.length);

      let next = 0;
      const worker = async () => {
        while (next < selected.length) {
          const i = next++;
          const input = this.describe(selected[i]);
          rows[i] = { input, outcome: await triageWithFallback(provider, input) };
        }
      };
      await Promise.all(Array.from({ length: CONCURRENCY }, worker));

      const markdown = this.render(rows, this.failures.length);
      const dir = path.resolve('triage-report');
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, 'triage.md'), markdown);
      writeFileSync(path.join(dir, 'triage.json'), JSON.stringify(rows, null, 2));
      if (process.env.GITHUB_STEP_SUMMARY)
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
      logger.info(`AI triage written to ${path.join('triage-report', 'triage.md')}`);
    } catch (error) {
      logger.warn(`AI triage skipped: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  printsToStdio() {
    return false;
  }

  private describe({ test, result }: Failure): FailureInput {
    const evidence = result.attachments
      .filter((a) => a.body && /request|response/i.test(a.name))
      .slice(-4)
      .map((a) => ({ name: a.name, body: redact(a.body!.toString('utf8'), 1200) }));
    return {
      title: test.titlePath().slice(3).join(' › '),
      project: test.parent.project()?.name ?? '',
      file: path.relative(process.cwd(), test.location.file),
      tags: test.tags,
      error: redact(result.errors.map((e) => e.message ?? '').join('\n')),
      evidence,
    };
  }

  private render(rows: Row[], total: number): string {
    const lines = [
      '## AI triage of failed tests',
      '',
      `${total} failed. Showing ${rows.length}. Suggestions only: always check the trace.`,
      '',
      '| Test | Category | Likely cause | Suggested action | Confidence | Source |',
      '| --- | --- | --- | --- | --- | --- |',
    ];
    const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
    for (const { input, outcome } of rows) {
      lines.push(
        `| ${cell(input.title)} | ${outcome.category} | ${cell(outcome.likelyCause)} | ${cell(outcome.suggestedAction)} | ${outcome.confidence} | ${cell(outcome.source)} |`,
      );
    }
    const notes = rows
      .filter((r) => r.outcome.note)
      .map((r) => `- ${r.input.title}: ${r.outcome.note}`);
    if (notes.length) lines.push('', 'Notes:', ...notes);
    return `${lines.join('\n')}\n`;
  }
}
