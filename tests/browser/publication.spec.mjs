import { test, expect } from '@playwright/test';

test('unknown paths return the custom 404 and offer a working route to the book', async ({ page }) => {
  const response = await page.goto('/a-page-that-does-not-exist/');
  expect(response.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Read the Codex' }).click();
  await expect(page).toHaveURL(/\/codex\/$/);
});

test('the continuous edition prints all eight chapters with reading controls removed', async ({ page }) => {
  await page.goto('/codex/read-all/');
  const examination = page.locator('article').last().getByRole('link', { name: 'Critical examination' });
  await expect(examination).toBeVisible();
  await expect(examination).toHaveAttribute('href', '/questions/');
  await page.emulateMedia({ media: 'print' });
  await expect(examination).toBeHidden();
  await expect(page.locator('header.masthead')).toBeHidden();
  await expect(page.locator('footer.site-footer')).toBeHidden();
  const chapters = page.locator('article');
  await expect(chapters).toHaveCount(8);
  for (const chapter of await chapters.all()) await expect(chapter).toBeVisible();
});
