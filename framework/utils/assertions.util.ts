import { expect, test } from '@playwright/test';

/**
 * Soft assertion: records the failure and carries on, so one run reports every problem.
 * The message says what should be true and names the ids involved.
 */
export function softAssert<T>(actual: T, message: string) {
  return expect.soft(actual, message);
}

/**
 * Hard assertion: stops the test. Use it only when the rest of the test cannot continue.
 */
export function assert<T>(actual: T, message: string) {
  return expect(actual, message);
}

/**
 * Polls until `check` returns a truthy value or the timeout passes. No fixed sleeps.
 */
export async function assertPoll<T>(
  description: string,
  check: () => Promise<T>,
  options: { timeout?: number; intervals?: number[] } = {},
): Promise<void> {
  await test.step(`Poll: ${description}`, async () => {
    await expect
      .poll(check, {
        message: description,
        timeout: options.timeout ?? 10_000,
        intervals: options.intervals ?? [250, 500, 1000],
      })
      .toBeTruthy();
  });
}
