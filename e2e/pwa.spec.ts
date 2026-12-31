import { expect, test } from '@playwright/test';

test('opens offline after the first visit', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  await context.setOffline(true);
  // Confirm the network really is off, so the reload can only use the cache.
  const online = await page.evaluate(() =>
    fetch('./not-cached').then(
      () => true,
      () => false,
    ),
  );
  expect(online).toBe(false);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Azul Scorer' })).toBeVisible();
});

test('meets the browser’s install requirements', async ({ page, context }) => {
  await page.goto('./');
  const client = await context.newCDPSession(page);
  const manifest = await client.send('Page.getAppManifest');
  expect(manifest.url).toContain('/azul/');
  expect(manifest.errors).toEqual([]);

  const { installabilityErrors } = await client.send('Page.getInstallabilityErrors');
  // Playwright's browser contexts are always incognito, which blocks installing.
  const errors = installabilityErrors.filter((error) => error.errorId !== 'in-incognito');
  expect(errors).toEqual([]);
});
