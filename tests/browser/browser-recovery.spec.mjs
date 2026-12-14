import { expect, test } from '@playwright/test';

test('ritual marks recover when storage access is only blocked at startup', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        Object.defineProperty(window, 'localStorage', original);
        throw new DOMException('Temporarily blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/rituals/?session=review');
  await expect(page.locator('#storage-note')).toContainText('unavailable');
  await page.getByRole('checkbox').check();
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('solism.practice.checkmarks.v1')));
  expect(record?.ids).toEqual(['review']);
  await expect(page.locator('#storage-note')).not.toContainText('unavailable');
});

test('reader controls keep working when the browser limits history updates', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    history.replaceState = () => { throw new DOMException('History limited', 'SecurityError'); };
  });

  await page.goto('/rituals/');
  await page.locator('[data-select-session="review"]').click();
  await expect(page.locator('#session')).toHaveValue('review');
  await expect(page.locator('#session')).toBeFocused();

  await page.goto('/quotes/');
  const search = page.locator('#quote-search');
  await search.fill('zzznotarealword');
  await page.locator('#quote-reset').click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();

  await page.goto('/brotherhood/');
  await page.getByRole('link', { name: 'The pupil', exact: true }).click();
  await expect(page.locator('#pupil')).toBeVisible();
  expect(errors).toEqual([]);
});
