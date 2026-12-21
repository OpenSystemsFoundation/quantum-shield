import { test, expect } from '@playwright/test';

/** A failed cross-origin fetch inside the scan worker is what a missing CORS entry looks like. */
test('a scan the browser blocks shows the CORS setup steps, and Test again starts a new scan', async ({ page, context }) => {
  await context.route('https://acme.my.salesforce.com/**', (route) => route.abort());
  await page.goto('/');
  await page.evaluate(() =>
    sessionStorage.setItem(
      'qs.session.v1',
      JSON.stringify({
        accessToken: 'not-a-token',
        instanceUrl: 'https://acme.my.salesforce.com',
        apiVersion: '66.0',
        issuedAt: new Date().toISOString(),
        org: { orgId: '00D000000000001', orgName: 'Acme', userId: '005000000000001' },
      }),
    ),
  );

  await page.goto('/app/scan/?id=blocked-1');
  await expect(page.getByTestId('cors-panel')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('cors-panel')).toContainText('http://localhost:4321');

  await page.getByRole('button', { name: 'Test again' }).click();
  await page.waitForURL((url) => url.searchParams.get('id') !== 'blocked-1');
  await expect(page.getByTestId('cors-panel')).toBeVisible({ timeout: 30_000 });
});
