import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const key = 'solism.lab.results.v1';
const ritualKey = 'solism.practice.checkmarks.v1';
const action = (page, name) => page.getByRole('button', { name, exact: true });
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

test('a double click has one target, the score stays hidden, and no trial sends data', async ({ page, baseURL }) => {
  const unexpected = [];
  await page.addInitScript(() => {
    window.draws = 0;
    window.blocked = [];
    window.addEventListener('securitypolicyviolation', event => window.blocked.push(event.violatedDirective));
    Crypto.prototype.getRandomValues = bytes => bytes.fill(window.draws++ % 2);
  });
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin !== new URL(baseURL).origin || url.search || request.method() !== 'GET' ||
        ['xhr', 'fetch', 'ping', 'websocket'].includes(request.resourceType())) unexpected.push(url.pathname);
  });
  await page.goto('/lab/psychic/');
  await action(page, 'Start experiment').click();
  expect(await page.evaluate(() => window.draws)).toBe(0);
  await action(page, 'Sun').evaluate(node => { node.click(); node.click(); });
  await expect(page.locator('[data-step]')).toHaveText('Prediction 1 locked');
  expect(await page.evaluate(() => window.draws)).toBe(1);
  await expect(page.locator('[data-trial]')).not.toContainText(/hit|miss|score/i);
  for (let n = 1; n < 40; n++) {
    await action(page, 'Next prediction').click();
    await action(page, 'Sun').click();
  }
  await expect(page.locator('[data-report]')).toContainText('20/40 hits · 20 misses');
  await expect(page.locator('[data-report]')).toContainText('95% Wilson interval');
  expect(await page.evaluate(() => window.draws)).toBe(40);
  expect(await saved(page)).toBeNull();
  expect(unexpected).toEqual([]);
  expect(await page.evaluate(() => window.blocked)).toEqual([]);
  expect(new URL(page.url()).search).toBe('');
});

test('optional saving marks an interrupted attempt and allows inspection, export and isolated deletion', async ({ page }) => {
  await page.goto('/lab/psychic/');
  await page.evaluate(key => localStorage.setItem(key, 'ritual marker'), ritualKey);
  await page.locator('[data-save]').check();
  await action(page, 'Start experiment').click();
  await action(page, 'Moon').click();
  await page.reload();
  expect(await saved(page)).toMatchObject([{ complete: false, summary: expect.stringContaining('1 of 40') }]);
  await page.goto('/lab/cognitive/');
  await action(page, 'Start experiment').click();
  await action(page, 'Stop and mark incomplete').click();
  await action(page, 'Save this attempt').click();
  await page.goto('/lab/results/');
  await expect(page.locator('[data-status]')).toHaveText('0 complete · 2 incomplete');
  const first = page.locator('[data-history] article').first();
  await first.getByText('Inspect attempt').click();
  await expect(first.getByText(/Planned outcome/)).toBeVisible();
  const download = page.waitForEvent('download');
  await action(page, 'Export all').click();
  const file = await download;
  expect(JSON.parse(await readFile(await file.path(), 'utf8'))).toEqual(await saved(page));
  await first.getByRole('button', { name: 'Delete attempt' }).click();
  await expect(page.locator('[data-status]')).toHaveText('0 complete · 1 incomplete');
  await action(page, 'Clear all Lab results').click();
  await action(page, 'Confirm deletion').click();
  expect(await saved(page)).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), ritualKey)).toBe('ritual marker');
});

test('denied storage keeps an attempt usable and explains recovery', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Denied', 'SecurityError'); } });
  });
  await page.goto('/lab/psychic/');
  await page.locator('[data-save]').check();
  await action(page, 'Start experiment').click();
  await action(page, 'Sun').click();
  await action(page, 'Stop and mark incomplete').click();
  await expect(page.locator('[data-notice]')).toContainText('not saved');
  await expect(action(page, 'Export attempt')).toBeVisible();
  await page.goto('/lab/results/');
  await expect(page.locator('[data-status]')).toContainText('storage is unavailable');
});

test('counterbalanced attention records elapsed intervals, interruptions and paired differences', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => { Crypto.prototype.getRandomValues = bytes => bytes.fill(1); });
  await page.goto('/lab/consciousness/');
  await page.locator('[data-save]').check();
  await action(page, 'Start experiment').click();
  for (const subject of ['Breath', 'Sound', 'Sound', 'Breath']) {
    await expect(page.locator('[data-step]')).toContainText('Before · ' + subject);
    await action(page, '3 · Mixed').click();
    await action(page, 'Mark interruption').click();
    await page.clock.fastForward(30100);
    await expect(page.locator('[data-step]')).toContainText('After · ' + subject);
    await action(page, subject === 'Breath' ? '5 · Fully focused' : '4 · Mostly steady').click();
  }
  const [row] = await saved(page);
  expect(row.complete).toBe(true);
  expect(row.summary).toContain('Average difference was 1 point');
  expect(row.notes).toHaveLength(4);
  expect(row.notes.every(note => /seconds · interruptions 1/.test(note))).toBe(true);
});

test('keyboard and shape cues complete four practice and 24 balanced scored trials', async ({ page }) => {
  await page.goto('/lab/cognitive/');
  await page.locator('[data-shapes]').check();
  await action(page, 'Start experiment').click();
  for (let n = 0; n < 28; n++) {
    const stimulus = page.locator('.lab-word');
    await expect(stimulus).toHaveAccessibleName(/Target shape (circle|square)/);
    const label = await stimulus.getAttribute('data-ink') === 'Blue' ? 'Blue · circle' : 'Yellow · square';
    const answer = action(page, label);
    if (n === 0) { await expect(answer).toBeEnabled(); await answer.focus(); await page.keyboard.press('Enter'); }
    else await answer.click();
    if (n < 27) await action(page, n < 3 ? 'Next practice' : n === 3 ? 'Begin scored trials' : 'Next trial').click();
  }
  await expect(page.locator('[data-report]')).toContainText('Matching · 12/12 correct');
  await expect(page.locator('[data-report]')).toContainText('Conflicting · 12/12 correct');
  expect(await saved(page)).toBeNull();
});

test('only the empty results shell ships, excluded from indexing', async ({ page, request }) => {
  await page.goto('/lab/results/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/lab/results/');
  await expect(page.locator('[data-history] article')).toHaveCount(0);
});

test('Lab methods and instructions remain readable with scripts disabled', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    for (const id of ['psychic', 'cognitive', 'consciousness']) {
      await page.goto('/lab/' + id + '/');
      await expect(page.locator('#method')).toBeVisible();
      await expect(page.getByText(/Turn on JavaScript/)).toBeVisible();
      await expect(action(page, 'Start experiment')).toBeHidden();
    }
  } finally { await page.close(); }
});

test('Lab pages fit a narrow screen with labels, headings and accessible controls', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const route of ['', 'psychic/', 'consciousness/', 'cognitive/', 'results/', 'methods/']) {
    await page.goto('/lab/' + route);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(320);
    const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(report.violations.map(v => [v.id, v.nodes.map(n => n.target)]), route).toEqual([]);
  }
});
