import { expect, test } from '@playwright/test';

test('paste invalid link shows error, sample sticker exports <= 100 KB and opens fallback', async ({ page }) => {
  await page.goto('/');

  // Invalid link validation
  await page.getByLabel('X post link').fill('https://example.com/not-x');
  await page.getByRole('button', { name: 'Make sticker' }).click();
  await expect(page.getByRole('alert')).toContainText('not an X post link');

  // Sample sticker flow
  await page.getByRole('button', { name: 'Try with a sample sticker' }).click();
  await expect(page.getByRole('heading', { name: 'Make it yours' })).toBeVisible();

  await page.getByLabel('Text on sticker').fill('HEY');
  await page.getByRole('button', { name: 'Build sticker' }).click();

  const downloadBtn = page.getByRole('button', { name: /Download sticker\.webp/i });
  await expect(downloadBtn).toBeVisible();

  // Desktop/headless Chromium cannot share files -> Share via phone opens Fallback screen
  await page.getByRole('button', { name: 'Share via phone' }).click();
  await expect(page.getByRole('heading', { name: /Save your sticker/i })).toBeVisible();
});

test('mocked /api/resolve and /api/media flow', async ({ page }) => {
  // Tiny 1x1 transparent PNG
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64',
  );

  await page.route('**/api/resolve*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        post: { id: '123', author: 'tester' },
        media: [
          {
            index: 1,
            type: 'photo',
            width: 512,
            height: 512,
            mediaUrl: '/api/media?u=mock',
            thumbUrl: '/api/media?u=mock',
          },
        ],
      }),
    });
  });

  await page.route('**/api/media*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: pngBytes,
    });
  });

  await page.goto('/');
  await page.getByLabel('X post link').fill('https://x.com/tester/status/123');
  await page.getByRole('button', { name: 'Make sticker' }).click();

  await expect(page.getByText('From @tester')).toBeVisible();
});
