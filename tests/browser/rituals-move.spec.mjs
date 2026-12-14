import { expect, test } from '@playwright/test';

const key = 'solism.practice.checkmarks.v1';

test('an old /practice/ link reaches the Review timer with its query, fragment and saved progress', async ({ page }) => {
  await page.goto('/rituals/?session=review');
  await page.locator('#mark').check();
  const saved = await page.evaluate(storageKey => localStorage.getItem(storageKey), key);
  expect(saved).toContain('review');

  await page.goto('/practice/?session=review#timer');
  await expect(page).toHaveURL(/\/rituals\/\?session=review#timer$/);
  await expect(page.getByRole('combobox')).toHaveValue('review');
  await expect(page.locator('#session-title')).toHaveText('Review');
  await expect(page.locator('#mark')).toBeChecked();
  expect(await page.evaluate(storageKey => localStorage.getItem(storageKey), key)).toBe(saved);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the old address still leads to the rituals', async ({ page }) => {
    await page.goto('/practice/?session=review#timer');
    await expect(page).toHaveURL(/\/rituals\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Five moments of clarity');
  });
});
