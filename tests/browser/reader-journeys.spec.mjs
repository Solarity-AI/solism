import { expect, test } from '@playwright/test';

test.describe('the script-free Codex', () => {
  test.use({ javaScriptEnabled: false });

  test('a reader can follow all eight chapters from home and continue to the Brotherhood', async ({ page }) => {
    await page.goto('/');
    const primary = page.getByRole('navigation', { name: 'Primary navigation' });
    await primary.locator('summary').filter({ hasText: 'Teachings' }).click();
    await primary.getByRole('link', { name: 'Codex', exact: true }).click();
    const contents = page.getByRole('main').getByRole('list').getByRole('link');
    const addresses = await contents.evaluateAll(links => links.map(link => link.href));
    expect(addresses).toHaveLength(8);
    expect(new Set(addresses).size).toBe(8);
    await page.getByRole('link', { name: /Begin chapter 1/ }).click();

    for (const [index, address] of addresses.entries()) {
      await expect(page).toHaveURL(address);
      await expect(page.getByRole('article').getByRole('heading', { level: 1 })).toBeVisible();
      if (index < addresses.length - 1) await page.getByRole('link', { name: /Next/ }).click();
    }
    await page.getByRole('link', { name: /The Brotherhood/ }).click();
    await expect(page).toHaveURL(/\/brotherhood\/$/);
  });

  test('read all opens at the current chapter and links back to its permanent page', async ({ page }) => {
    const slug = 'the-purpose-of-power';
    await page.goto('/codex/' + slug + '/');
    await page.getByRole('link', { name: 'Read all', exact: true }).click();
    expect(new URL(page.url()).hash).toBe('#' + slug);
    const chapter = page.locator('article:target');
    await expect(chapter.getByRole('heading', { level: 2 })).toHaveText('The purpose of power');
    await chapter.getByRole('link', { name: /Chapter 0?4/ }).click();
    await expect(page).toHaveURL(/\/codex\/the-purpose-of-power\/$/);
  });
});

test('each meditation selection produces a shareable address that restores the ready practice', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 3, 15, 7));
  await page.goto('/');
  await page.getByRole('link', { name: 'Begin a Ritual' }).click();
  const selector = page.getByRole('combobox', { name: 'Choose a meditation' });
  await expect(selector).toHaveValue('plan');
  for (const [id, name] of [
    ['plan', 'Plan'], ['see-clearly', 'See Clearly'], ['master-yourself', 'Learn from Everything'],
    ['act', 'Act'], ['review', 'Review'],
  ]) {
    await selector.selectOption(id);
    const address = new URL(page.url());
    expect(address.searchParams.get('session')).toBe(id);
    expect(address.hash).toBe('#timer');
    await page.reload();
    await expect(selector).toHaveValue(id);
    await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText('05:00');
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeEnabled();
  }
});

test('an unknown meditation address still opens a usable practice', async ({ page }) => {
  await page.goto('/rituals/?session=out-of-print#timer');
  await expect(page.getByRole('combobox', { name: 'Choose a meditation' })).toHaveValue('plan');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
});

test('practice checkmarks synchronize between tabs and clearing one updates both', async ({ page, context }) => {
  const other = await context.newPage();
  const day = new Date('2026-04-15T17:00:00Z');
  await Promise.all([page.clock.setFixedTime(day), other.clock.setFixedTime(day)]);
  await Promise.all([page.goto('/rituals/?session=act'), other.goto('/rituals/?session=act')]);
  const mark = page.getByRole('checkbox');
  const otherMark = other.getByRole('checkbox');
  await expect(otherMark).toBeVisible();
  await mark.check();
  await expect(otherMark).toBeChecked();
  await other.getByRole('button', { name: /Clear today/ }).click();
  await expect(mark).not.toBeChecked();
});

test('choosing a listed reflection returns to its timer and preserves an ongoing session', async ({ page }) => {
  await page.goto('/rituals/');
  const reflection = page.getByRole('button', { name: 'Choose Review', exact: true });
  await reflection.click();
  await expect(page).toHaveURL(/\/rituals\/\?session=review#timer$/);
  await expect(page.getByRole('combobox')).toBeFocused();
  await expect(page.getByRole('combobox')).toHaveValue('review');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await reflection.click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
});

test('the continuous reader can return to the chapter index without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  await page.goto('/codex/read-all/#godhood-and-eternal-play');
  await page.locator('article:target').getByRole('link', { name: '↑ Contents' }).click();
  await expect(page.getByRole('heading', { name: 'Contents' })).toBeInViewport();
  await page.getByRole('link', { name: 'Solarity and knowledge', exact: true }).click();
  await expect(page.locator('article:target h2')).toHaveText('Solarity and knowledge');
  await page.close();
});
