import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

const apiBaseURL = process.env.API_BASE_URL ?? 'https://restful-booker.herokuapp.com';
const uiBaseURL = process.env.UI_BASE_URL ?? 'https://www.saucedemo.com';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['./framework/reporters/ai-triage.reporter.ts'],
    ...(process.env.CI ? ([['github']] as const) : []),
    // Sharded CI jobs write a blob report; a later job merges the shards into one HTML report.
    ...(process.env.PW_BLOB ? ([['blob']] as const) : []),
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'unit',
      testMatch: /.*\.unit\.spec\.ts/,
    },
    {
      name: 'api',
      testMatch: /.*\.api\.spec\.ts/,
      use: { baseURL: apiBaseURL, extraHTTPHeaders: { Accept: 'application/json' } },
    },
    {
      name: 'e2e',
      testMatch: /.*\.e2e\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: uiBaseURL },
    },
    // Deliberate failures that show the triage report. Off unless TRIAGE_DEMO=1.
    ...(process.env.TRIAGE_DEMO
      ? [
          {
            name: 'triage-demo',
            testMatch: /.*\.demo\.spec\.ts/,
            use: { ...devices['Desktop Chrome'] },
          },
        ]
      : []),
  ],
});
