import { test, expect } from '@playwright/test';

test('changing the device clock leaves the active countdown unchanged', async ({ page }) => {
  const start = new Date('2026-04-15T10:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start);
  await page.goto('/practice/');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.clock.fastForward(60000);
  for (const hour of [14, 8]) {
    await page.clock.setSystemTime(new Date(Date.UTC(2026, 3, 15, hour)));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByRole('timer')).toHaveText('04:00', { timeout: 1000 });
  }
});

test('a read failure preserves stored checkmarks and pending changes recover together', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-04-15T12:00:00Z'));
  await page.goto('/practice/');
  const mark = page.getByRole('checkbox');
  const selector = page.getByRole('combobox');
  await mark.check();
  await page.evaluate(() => {
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key === 'solism.practice.checkmarks.v1') {
        Storage.prototype.getItem = read;
        throw new DOMException('Temporarily unavailable', 'SecurityError');
      }
      return read.call(this, key);
    };
  });
  await selector.selectOption('review');
  await mark.check();
  await expect(page.locator('[data-session-mark]:visible')).toHaveCount(2, { timeout: 1000 });
  await selector.selectOption('act');
  await mark.check();
  await page.reload();
  await expect(page.locator('[data-session-mark]:visible')).toHaveCount(3);
});

test('another tab updating storage preserves local changes after a failed write', async ({ page, context }) => {
  const other = await context.newPage();
  const midday = new Date('2026-04-15T12:00:00Z');
  await Promise.all([page.clock.setFixedTime(midday), other.clock.setFixedTime(midday)]);
  await page.goto('/practice/?session=plan');
  await other.goto('/practice/?session=review');
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'solism.practice.checkmarks.v1') {
        Storage.prototype.setItem = write;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      write.call(this, key, value);
    };
  });
  await page.getByRole('checkbox').check();
  await other.getByRole('checkbox').check();
  await expect(page.locator('[data-session-mark]:visible')).toHaveCount(2, { timeout: 1000 });
  await page.getByRole('combobox').selectOption('act');
  await page.getByRole('checkbox').check();
  await page.reload();
  await expect(page.locator('[data-session-mark]:visible')).toHaveCount(3);
});
