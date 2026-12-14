import { test, expect } from '@playwright/test';

test('unknown paths return the custom 404 and offer a working route to the book', async ({ page }) => {
  const response = await page.goto('/a-page-that-does-not-exist/');
  expect(response.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByText('Check the address or choose a chapter from the Codex.')).toBeVisible();
  await page.setViewportSize({ width: 2560, height: 1440 });
  const centerOffset = await page.locator('.missing').evaluate(element => {
    const middle = node => node.getBoundingClientRect().top + node.getBoundingClientRect().height / 2;
    return Math.abs(middle(element) - middle(element.closest('main')));
  });
  expect(centerOffset).toBeLessThan(2);
  await page.getByRole('link', { name: 'Browse all chapters' }).click();
  await expect(page).toHaveURL(/\/codex\/$/);
});

test('the continuous edition prints all eight chapters with reading controls removed', async ({ page }) => {
  await page.goto('/codex/read-all/');
  const examination = page.locator('article').last().getByRole('link', { name: 'The Brotherhood' });
  await expect(examination).toBeVisible();
  await expect(examination).toHaveAttribute('href', '/brotherhood/');
  await page.emulateMedia({ media: 'print' });
  await expect(examination).toBeHidden();
  await expect(page.locator('header.masthead')).toBeHidden();
  await expect(page.locator('footer.site-footer')).toBeHidden();
  const chapters = page.locator('article');
  await expect(chapters).toHaveCount(8);
  for (const chapter of await chapters.all()) await expect(chapter).toBeVisible();
});
