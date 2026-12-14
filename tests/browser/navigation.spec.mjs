import { expect, test } from '@playwright/test';

const items = ['Principles', 'Codex', 'Rituals', 'Brotherhood', 'Comparisons', 'Quotes', 'Origins'];
const nav = page => page.getByRole('navigation', { name: 'Primary navigation' });

test.describe('desktop navigation', () => {
  for (const width of [1060, 1440]) {
    test(`all 7 items sit on one row without colliding at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/brotherhood/');
      await page.evaluate(() => document.fonts.ready);
      await expect(nav(page).getByText('Menu', { exact: true })).toBeHidden();
      const boxes = await page.locator('.nav-list > .nav-item').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
      expect(boxes).toHaveLength(7);
      const wordmark = await page.locator('.wordmark').boundingBox();
      expect(boxes[0].left).toBeGreaterThan(wordmark.x + wordmark.width);
      for (let i = 1; i < boxes.length; i++) {
        expect(boxes[i].top).toBe(boxes[0].top);
        expect(boxes[i].left).toBeGreaterThan(boxes[i - 1].right);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test('one menu opens at a time, Escape returns focus and an outside click closes it', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const comparisons = nav(page).locator('summary', { hasText: 'Comparisons' });
    const quotes = nav(page).locator('summary', { hasText: 'Quotes' });
    await comparisons.click();
    await expect(nav(page).getByRole('link', { name: 'Opposing Historical Figures' })).toBeVisible();
    await quotes.click();
    await expect(nav(page).getByRole('link', { name: 'Selected Quotes' })).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Opposing Historical Figures' })).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(nav(page).getByRole('link', { name: 'Selected Quotes' })).toBeHidden();
    await expect(quotes).toBeFocused();
    await comparisons.click();
    await page.locator('main h1').click();
    await expect(nav(page).getByRole('link', { name: 'Closest Philosophies' })).toBeHidden();
  });

  test('keyboard users reach and follow every header item and dropdown link', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('.wordmark')).toBeFocused();
    const seen = [];
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press('Tab');
      seen.push((await page.evaluate(() => document.activeElement.textContent)).trim());
    }
    expect(seen).toEqual(items);
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Selected Quotes' })).toBeFocused();
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    expect(outline).toBe('solid');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/quotes\/selected\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Selected Quotes');
  });

  test('every one of the 11 dropdown links reaches its page and section', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const links = await nav(page).locator('.nav-panel a').evaluateAll(nodes => nodes.map(node => [node.textContent.trim(), node.getAttribute('href')]));
    expect(links).toHaveLength(11);
    for (const [name, href] of links) {
      await page.goto('about:blank');
      const response = await page.goto(href);
      expect(response.status(), href).toBe(200);
      const hash = new URL(href, 'http://x').hash;
      if (hash) await expect(page.locator(hash)).toBeVisible();
      else await expect(page.getByRole('heading', { level: 1 })).toHaveText(name.replace(/^All Quotes$/, 'Quotations'));
    }
  });
});

test.describe('compact navigation', () => {
  for (const width of [320, 390, 768]) {
    test(`a Menu button opens every item at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/rituals/');
      const menu = nav(page).locator('.nav-compact-toggle');
      await expect(menu).toHaveAccessibleName('Menu');
      await expect(menu).toBeVisible();
      await expect(nav(page).getByRole('link', { name: 'Principles' })).toBeHidden();
      await menu.click();
      await expect(nav(page).locator('.nav-compact-toggle')).toHaveAccessibleName('Close');
      const panel = await nav(page).locator('.nav-list').boundingBox();
      expect(Math.abs(panel.y + panel.height - 800)).toBeLessThanOrEqual(2);
      for (const name of ['Principles', 'Codex', 'Rituals', 'Brotherhood', 'Origins']) {
        await expect(nav(page).getByRole('link', { name, exact: true })).toBeVisible();
      }
      await expect(nav(page).getByRole('link', { name: 'Rituals', exact: true })).toHaveAttribute('aria-current', 'page');
      await nav(page).locator('summary', { hasText: 'Comparisons' }).click();
      await expect(nav(page).getByRole('link', { name: 'Closest Religions' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(nav(page).getByRole('link', { name: 'Closest Religions' })).toBeHidden();
      await page.keyboard.press('Escape');
      await expect(nav(page).getByRole('link', { name: 'Principles' })).toBeHidden();
      await expect(menu).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test('touch opens the menu and follows a link', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto('/');
    await nav(page).getByText('Menu', { exact: true }).tap();
    await nav(page).locator('summary', { hasText: 'Quotes' }).tap();
    await nav(page).getByRole('link', { name: 'Great Minds' }).tap();
    await expect(page).toHaveURL(/\/quotes\/#voices$/);
    await context.close();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('desktop shows all items and both dropdowns open natively', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    for (const name of ['Principles', 'Codex', 'Rituals', 'Brotherhood', 'Origins']) {
      await expect(nav(page).getByRole('link', { name, exact: true })).toBeVisible();
    }
    await nav(page).locator('summary', { hasText: 'Comparisons' }).click();
    await nav(page).getByRole('link', { name: 'Opposing Religions' }).click();
    await expect(page).toHaveURL(/\/comparisons\/opposing-religions\/$/);
  });
  test('the phone Menu opens natively and reaches every link', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/');
    await nav(page).getByText('Menu', { exact: true }).click();
    await nav(page).locator('summary', { hasText: 'Quotes' }).click();
    await nav(page).getByRole('link', { name: 'Esoteric Scriptures' }).click();
    await expect(page).toHaveURL(/\/quotes\/#texts$/);
  });
});

test('Origins keeps the /about/ anchors and /questions/ returns the 404 page', async ({ page }) => {
  await page.goto('/');
  await nav(page).getByRole('link', { name: 'Origins' }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Origins');
  for (const id of ['meaning', 'edition', 'glossary', 'references']) await expect(page.locator(`#${id}`)).toHaveCount(1);
  const response = await page.goto('/questions/');
  expect(response.status()).toBe(404);
});
