import { test, expect } from '@playwright/test';

test.describe('SportAdmin Demo - E2E & API', () => {

  test('API-test: Hämta och verifiera föreningsdata (REST API)', async ({ request }) => {
    const response = await request.get('https://playwright.dev');
    expect(response.status()).toBe(200);
   expect(response.headers()['content-type']).toContain('text/html');
  });

  test('UI-test: Verifiera att startsidan laddar korrekt', async ({ page }) => {
    await page.goto('https://playwright.dev');
    await expect(page).toHaveTitle(/Playwrightnew/);
    await expect(page.getByRole('link', { name: 'Get started' })).toBeVisible();
  });

});
