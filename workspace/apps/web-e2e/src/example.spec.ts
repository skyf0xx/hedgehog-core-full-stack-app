import { test, expect } from '@playwright/test';

test('renders the base page', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('h1')).toContainText('Hedgehog');
});

test('head carries the favicon, apple-touch icon, and share image', async ({
  page,
  request,
}) => {
  await page.goto('/');

  await expect(
    page.locator('link[rel="icon"][href="/favicon.ico"]'),
  ).toHaveCount(1);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /og-image\.png$/,
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  );
  for (const path of [
    '/favicon.ico',
    '/apple-touch-icon.png',
    '/og-image.png',
  ]) {
    expect((await request.get(path)).ok()).toBe(true);
  }
});
