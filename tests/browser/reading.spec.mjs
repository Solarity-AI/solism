import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages = ['/', '/principles/', '/codex/', '/codex/the-universe-learns/', '/codex/read-all/', '/rituals/', '/brotherhood/', '/about/',
  '/quotes/', '/quotes/selected/', '/comparisons/closest-philosophies/', '/comparisons/opposing-historical-figures/'];

for (const width of [320, 390, 768, 1060, 1440]) {
  test(`reading routes fit the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of pages) {
      const response = await page.goto(path);
      expect(response.status(), path).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('h1')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
    }
  });
}

for (const path of pages) {
  test(`contrast, labels, landmarks and keyboard focus on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    const report = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    expect(report.violations.map(v => [v.id, v.nodes.map(n => n.target)]), path).toEqual([]);
  });
}

test('Codex, rituals and Brotherhood are readable with JavaScript disabled', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  await page.goto('/');
  await page.getByRole('link', { name: 'Read the Codex' }).click();
  await expect(page).toHaveURL(/\/codex\/the-universe-learns\/$/);
  await expect(page.locator('article .chapter-copy p').first()).toBeVisible();
  await page.goto('/codex/read-all/');
  await expect(page.locator('article')).toHaveCount(8);
  await page.goto('/rituals/');
  await expect(page.getByText('One rule to test tomorrow.', { exact: false }).last()).toBeVisible();
  await expect(page.locator('.rhythm').getByRole('heading', { name: 'Act', exact: true })).toBeVisible();
  await page.goto('/brotherhood/');
  for (const heading of ['What did I teach him for?', 'What do I owe my teacher?', 'Whose work holds up?']) {
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
  await page.close();
});

test('reduced motion keeps the first actions available and usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const motion = await page.evaluate(() => ({
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    animations: document.getAnimations().filter(a => a.playState === 'running').length,
  }));
  expect(motion).toEqual({ reduce: true, animations: 0 });
  await page.getByRole('link', { name: 'Begin a Ritual' }).click();
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
});
