import { test, expect } from '@playwright/test';

const entries = page => page.locator('figure[data-quote]');
const visibleEntries = page => page.locator('figure[data-quote]:visible');

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every quotation, source and chapter link is available and permalinks reach their text', async ({ page }) => {
    await page.goto('/quotes/#s03');
    await expect(page.locator('#s03')).toBeInViewport();
    await expect(page.locator('#s03 .quote-text')).toHaveText(/see the lie that benefits me/);
    await expect(visibleEntries(page)).toHaveCount(50);
    await expect(page.getByRole('searchbox')).toBeHidden();
    await expect(page.locator('[data-source-note]')).toBeVisible();
    await page.locator('#s03').getByRole('link', { name: 'Read chapter 02 · Solarity and knowledge' }).click();
    await expect(page).toHaveURL(/\/codex\/solarity-and-knowledge\/$/);
    await expect(page.locator('figure.quotation--epigraph')).toContainText('see the lie that benefits me');
    await page.locator('figure.quotation--epigraph').getByRole('link', { name: 'Solist aphorism 03' }).click();
    await expect(page).toHaveURL(/\/quotes\/#s03$/);
    await expect(page.locator('#s03')).toBeInViewport();
  });

  test('readers can reach every collection section again without scripts', async ({ page }) => {
    await page.goto('/quotes/#e10');
    const index = page.getByRole('navigation', { name: 'Collection index' });
    await page.locator('#texts').getByRole('link', { name: 'Back to collection index' }).click();
    await expect(index).toBeFocused();
    await expect(index.getByRole('link', { name: 'Search quotations' })).toHaveCount(0);
    await index.getByRole('link', { name: /Great Minds/ }).click();
    await expect(page.locator('#voices h2')).toBeInViewport();
  });

  test('practice readings open as native disclosures', async ({ page }) => {
    await page.goto('/rituals/');
    const reading = page.locator('details[data-reading="review"]');
    await expect(reading.locator('.quote-text')).toBeHidden();
    await reading.getByText('Reading for Review').click();
    await expect(reading.locator('.quote-text')).toHaveText(/we learn by doing them/);
  });
});

test.describe('search and chapter selection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/quotes/');
    await expect(page.getByRole('searchbox')).toBeVisible();
  });

  test('a fresh visit shows all fifty, and search ignores diacritics and case', async ({ page }) => {
    await expect(visibleEntries(page)).toHaveCount(50);
    await expect(page.locator('#quote-count')).toHaveText('50 quotations');
    await page.getByRole('searchbox').fill('samhita');
    await expect(visibleEntries(page)).toHaveCount(2);
    await expect(page.locator('#e02')).toBeVisible();
    await expect(page.locator('#e03')).toBeVisible();
    await expect(page.locator('#quote-count')).toHaveText('2 of 50 quotations');
    await expect(page.locator('#aphorisms')).toBeHidden();
    await expect(page.locator('[data-count="texts"]')).toHaveText('2');
    await expect(page.locator('[data-count="aphorisms"]')).toHaveText('0');
  });

  test('equivalent search terms leave results and the live count untouched', async ({ page }) => {
    const search = page.getByRole('searchbox');
    await search.fill('seneca');
    await expect(visibleEntries(page).first()).toBeVisible();
    const mutations = await search.evaluate(input => {
      const observer = new MutationObserver(() => {});
      observer.observe(document.querySelector('.quotes-grid'), {
        subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'],
      });
      input.value = 'SENECA ';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const changes = observer.takeRecords().length;
      observer.disconnect();
      return changes;
    });
    expect(mutations).toBe(0);
    await expect(search).toHaveValue('SENECA ');
    await expect(visibleEntries(page).first()).toBeVisible();
  });

  test('author, theme and apostrophe searches, chapter selection and clear', async ({ page }) => {
    const search = page.getByRole('searchbox');
    await search.fill('FEYNMAN');
    await expect(visibleEntries(page)).toHaveCount(1);
    await expect(page.locator('#f03')).toBeVisible();
    await search.fill("one's values");
    await expect(visibleEntries(page)).toHaveCount(1);
    await expect(page.locator('#f09')).toBeVisible();
    await search.fill('self-mastery');
    await expect(page.locator('#s04')).toBeVisible();
    await expect(page.locator('#s17')).toBeVisible();
    await search.fill('');
    await page.getByRole('combobox', { name: 'Related chapter' }).selectOption('7');
    await expect(visibleEntries(page)).toHaveCount(2);
    await expect(page.locator('#s08')).toBeVisible();
    await expect(page.locator('[data-count="aphorisms"]')).toHaveText('1');
    await expect(page.locator('#aphorisms .quote-section-head')).not.toContainText('Twenty sayings');
    await expect(page.locator('#f17')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(visibleEntries(page)).toHaveCount(50);
    await expect(page.getByRole('combobox', { name: 'Related chapter' })).toHaveValue('');
    await expect(search).toBeFocused();
  });

  test('zero matches offer a way back to every quotation', async ({ page }) => {
    await page.getByRole('searchbox').fill('xylophone');
    await expect(visibleEntries(page)).toHaveCount(0);
    await expect(page.locator('#quote-count')).toHaveText('0 of 50 quotations');
    await expect(page.locator('#quote-empty')).toContainText('Check the spelling or try fewer words.');
    await page.getByRole('button', { name: 'Show all 50 quotations' }).click();
    await expect(visibleEntries(page)).toHaveCount(50);
    await expect(page.locator('#quote-empty')).toBeHidden();
  });

  test('a permalink hidden by the current filter clears it and shows its destination', async ({ page }) => {
    await page.getByRole('searchbox').fill('samhita');
    await expect(page.locator('#s16')).toBeHidden();
    await page.evaluate(() => { location.hash = 's16'; });
    await expect(page.locator('#s16')).toBeInViewport();
    await expect(page.getByRole('searchbox')).toHaveValue('');
    await expect(visibleEntries(page)).toHaveCount(50);
    await page.getByRole('searchbox').fill('feynman');
    await page.goBack();
    await expect(page).toHaveURL(/\/quotes\/$/);
    await page.goForward();
    await expect(page.locator('#s16')).toBeVisible();
    await expect(page.getByRole('searchbox')).toHaveValue('');
  });

  test('browser Back restores the search a reader left with', async ({ page }) => {
    await page.getByRole('searchbox').fill('sandcastle');
    await expect(visibleEntries(page)).toHaveCount(1);
    await page.locator('#s20').getByRole('link', { name: /Read chapter 08/ }).click();
    await expect(page).toHaveURL(/\/codex\/godhood-and-eternal-play\/$/);
    await page.goBack();
    await expect(page.getByRole('searchbox')).toHaveValue('sandcastle');
    await expect(visibleEntries(page)).toHaveCount(1);
    await expect(page.locator('#quote-count')).toHaveText('1 of 50 quotations');
  });

  test('a new visit does not inherit an earlier search', async ({ page }) => {
    await page.getByRole('searchbox').fill('sandcastle');
    await page.goto('/quotes/');
    await expect(page.getByRole('searchbox')).toHaveValue('');
    await expect(visibleEntries(page)).toHaveCount(50);
  });
});

test('keyboard users reach the search, the chapter selector and each entry link with visible focus', async ({ page }) => {
  await page.goto('/quotes/');
  const search = page.getByRole('searchbox');
  await search.focus();
  await page.keyboard.type('Huxley');
  await expect(visibleEntries(page)).toHaveCount(2);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/quotes\/$/);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Related chapter' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeFocused();
  await page.keyboard.press('Tab');
  const focused = page.locator(':focus');
  await expect(focused).toHaveAttribute('href', /^https:/);
  const outline = await focused.evaluate(el => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
});

test('the practice readings stay outside the timer and its live regions', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 3, 15, 9, 0) });
  await page.goto('/rituals/');
  await expect(page.locator('#timer details, [aria-live] details, [role=status] details')).toHaveCount(0);
  for (const [id, text] of [['plan', 'deliberately leave untouched'], ['see-clearly', 'I do not understand'],
    ['master-yourself', 'who crowned it emperor'], ['act', 'not knowledge, but action'], ['review', 'we learn by doing them']]) {
    await expect(page.locator(`details[data-reading="${id}"] .quote-text`)).toContainText(text);
  }
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.locator('details[data-reading="act"] summary').click();
  await page.clock.fastForward(60000);
  await expect(page.locator('#clock')).toHaveText('04:00');
  await expect(page.locator('#phase-name')).toContainText('Observe');
  await expect(page.locator('#session')).toHaveValue('plan');
});

test('the collection prints every entry and its source title, even after filtering', async ({ page }) => {
  await page.goto('/quotes/');
  await page.getByRole('searchbox').fill('samhita');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('searchbox')).toBeHidden();
  await expect(visibleEntries(page)).toHaveCount(50);
  await expect(page.locator('#f01 cite')).toBeVisible();
  const avoid = await page.locator('#s01').evaluate(el => getComputedStyle(el).breakInside);
  expect(avoid).toBe('avoid');
});

for (const width of [320, 390]) {
  test(`search state fits a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/quotes/');
    await page.getByRole('searchbox').fill('xylophone');
    await expect(page.getByRole('button', { name: 'Show all 50 quotations' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(entries(page)).toHaveCount(50);
  });
}

test('returning from filtered results keeps the selection and focuses search', async ({ page }) => {
  await page.goto('/quotes/');
  await page.locator('#quote-chapter').selectOption('7');
  const returns = page.getByRole('link', { name: 'Back to collection index' });
  await expect(returns).toHaveCount(2);
  await returns.last().click();
  const index = page.getByRole('navigation', { name: 'Collection index' });
  await expect(index).toBeFocused();
  await index.getByRole('link', { name: 'Search quotations' }).click();
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page.locator('#quote-chapter')).toHaveValue('7');
  await expect(visibleEntries(page)).toHaveCount(2);
});

for (const width of [360, 1440]) {
  test(`featured lines keep short words with the next word and set the work under the name at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/brotherhood/', '/codex/the-universe-learns/']) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const broken = await page.locator('figure.quotation--feature .quote-keep').evaluateAll(spans =>
        spans.filter(span => span.getClientRects().length > 1).map(span => span.textContent));
      expect(broken, path).toEqual([]);
    }
    const epigraph = page.locator('figure.quotation--epigraph');
    const name = await epigraph.locator('.quote-source').boundingBox();
    const work = await epigraph.locator('cite').boundingBox();
    expect(work.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
    await expect(epigraph.locator('figcaption')).toHaveText(/Carl Sagan, Cosmos/);
  });
}

test('the daily reflections fill the page width in columns, with no empty side column', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/rituals/');
  const heading = await page.locator('#reflections-title').boundingBox();
  const items = await page.locator('.reflections li').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().left));
  expect(Math.abs(items[0] - heading.x)).toBeLessThan(4);
  expect(new Set(items.map(Math.round)).size).toBeGreaterThanOrEqual(3);
});
