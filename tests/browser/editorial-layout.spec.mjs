import { expect, test } from '@playwright/test';

test('wide reading spreads keep the rail and article together', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 960 });
  for (const route of ['/principles/', '/about/', '/codex/the-universe-learns/']) {
    await page.goto(route);
    const rail = await page.locator('.book-rail').boundingBox();
    const article = await page.locator('.about-copy, .book-page').boundingBox();
    expect(rail.x).toBeCloseTo(1536 - article.x - article.width, 0);
  }
});

test('phone contents links align in 2 rows and value pairs remain in the reading width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const route of ['/principles/', '/about/']) {
    await page.goto(route);
    const links = await page.locator('.about-nav a').evaluateAll(items =>
      items.map(item => ({ x: item.offsetLeft, y: item.offsetTop, height: item.offsetHeight })));
    expect(links).toHaveLength(4);
    expect(links[0].y).toBe(links[1].y);
    expect(links[0].x).toBe(links[2].x);
    expect(links[2].y).toBe(links[3].y);
    expect(links.every(link => link.height >= 44)).toBe(true);
    if (route === '/principles/') {
      const table = await page.locator('.morality-table').boundingBox();
      expect(table.x + table.width).toBeLessThanOrEqual(360);
      await expect(page.locator('.morality-table tbody tr')).toHaveCount(7);
    }
  }
});
