import { test, expect } from '@playwright/test';

// Deliberate failures, only run by `npm run demo:triage`, to show the triage report.
test.describe('Triage demo', { tag: ['@Demo'] }, () => {
  test('Service is down', async ({ request }) => {
    await request.get('http://127.0.0.1:1/ping');
  });

  test('Status differs from the story', async () => {
    expect(500, 'creating a booking returns 200').toBe(200);
  });

  test('Locator no longer matches', async ({ page }) => {
    await page.setContent('<button>Save</button>');
    await page.getByRole('button', { name: 'Submit' }).click({ timeout: 1500 });
  });
});
