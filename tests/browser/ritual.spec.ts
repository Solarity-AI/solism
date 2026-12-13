import { test, expect } from '@playwright/test';

test('five-minute practice reaches the proper phases, pauses, resumes, and resets', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 3, 15, 9, 0) });
  await page.goto('/practice/?session=act#timer');
  await expect(page.locator('#session')).toHaveValue('act');
  await expect(page.locator('#reflection')).toHaveText('What do I already know how to do but keep postponing? Start it in the final minute.');
  const control = page.getByRole('button', { name: 'Start', exact: true });
  await control.focus();
  await page.keyboard.press('Enter');
  await page.clock.fastForward(60000);
  await expect(page.locator('#phase-name')).toHaveText('Phase 2 of 4 · Observe');
  await expect(page.locator('#clock')).toHaveText('04:00');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.locator('#phase-name')).toHaveText('Paused · Phase 2 of 4 · Observe');
  await page.clock.fastForward(110000);
  await expect(page.locator('#clock')).toHaveText('04:00');
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.clock.fastForward(60000);
  await expect(page.locator('#phase-name')).toContainText('Reflect');
  await page.clock.fastForward(120000);
  await expect(page.locator('#phase-name')).toContainText('Commit');
  await expect(page.locator('#phase-prompt')).toContainText('Begin the action');
  await page.clock.fastForward(60000);
  await expect(page.locator('#phase-name')).toHaveText('Session complete');
  await expect(page.locator('#clock')).toHaveText('00:00');
  await page.getByRole('button', { name: 'Start again' }).click();
  await page.clock.fastForward(30500);
  await page.getByRole('button', { name: 'Reset timer', exact: true }).press('Enter');
  await expect(page.locator('#clock')).toHaveText('05:00');
  await expect(control).toBeFocused();
});

test('a delayed pause after the deadline leaves the session complete', async ({ page }) => {
  const start = new Date('2026-04-15T10:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start);
  // A background tab may receive its click before any interval callback.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'setInterval', { value: () => 0 });
  });
  await page.goto('/practice/');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.clock.fastForward(301000);
  await page.locator('#timer-toggle').dispatchEvent('click');
  await expect(page.locator('#phase-name')).toHaveText('Session complete');
  await expect(page.getByRole('button', { name: 'Start again' })).toBeVisible();
});

test.describe('local-day checkmarks', () => {
  test.use({ timezoneId: 'America/Chicago' });

  test('checkmarks survive reload, clear on request, and roll over at local midnight', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-04-16T04:57:00Z') });
    await page.goto('/practice/');
    const checkbox = page.locator('#mark');
    await checkbox.check();
    await page.evaluate(() => localStorage.setItem('unrelated-key', 'untouched'));
    await page.reload();
    await expect(checkbox).toBeChecked();
    await page.locator('#session').selectOption('see-clearly');
    await expect(checkbox).not.toBeChecked();
    await checkbox.check();
    await expect(page.locator('[data-session-mark]:visible')).toHaveCount(2);
    await page.clock.fastForward(181000);
    await expect(checkbox).not.toBeChecked();
    await expect(page.locator('[data-session-mark]:visible')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('solism.practice.checkmarks.v1'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('unrelated-key'))).toBe('untouched');
    await checkbox.check();
    await page.locator('#clear-marks').press('Enter');
    await expect(checkbox).toBeFocused();
    await expect(checkbox).not.toBeChecked();
    await page.reload();
    await expect(checkbox).not.toBeChecked();
  });

  test('malformed checkmarks are removed on opening practice', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('solism.practice.checkmarks.v1', '{invalid');
    });
    await page.goto('/practice/');
    await expect(page.locator('#mark')).toBeVisible();
    await expect(page.locator('#mark')).not.toBeChecked();
    expect(await page.evaluate(() => localStorage.getItem('solism.practice.checkmarks.v1'))).toBeNull();
  });

  test('blocked storage preserves a usable timer and temporary marks', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    });
    await page.goto('/practice/?session=review');
    await page.locator('#mark').check();
    await expect(page.locator('#storage-note')).toContainText('while this page is open');
    await page.locator('#session').selectOption('plan');
    await page.locator('#session').selectOption('review');
    await expect(page.locator('#mark')).toBeChecked();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  });

  test('write-denied storage retains checkmarks for multiple meditations in memory', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError'); };
    });
    await page.goto('/practice/');
    await page.locator('#mark').check();
    await expect(page.getByRole('status')).toContainText('while this page is open');
    await expect(page.locator('#mark')).toHaveAccessibleDescription(/while this page is open/);
    await page.locator('#session').selectOption('review');
    await page.locator('#mark').check();
    await expect(page.locator('[data-session-mark]:visible')).toHaveCount(2);
    await page.locator('#clear-marks').click();
    await expect(page.locator('[data-session-mark]:visible')).toHaveCount(0);
  });
});

test('keyboard selector gives the three stated outcomes from identical scores', async ({ page }) => {
  await page.goto('/questions/#leadership-example');
  const results = page.locator('#rule-results .outcome:visible');
  await expect(results).toHaveCount(1);
  await expect(results).toContainText('Nobody qualifies.');
  await page.locator('#rule').focus();
  await page.keyboard.press('e');
  await expect(results).toContainText('Candidate B wins with 93.0.');
  await page.reload();
  await page.locator('#rule').focus();
  await page.keyboard.press('j');
  await expect(results).toContainText('Candidate A wins.');
});

test.describe('static reading', () => {
  test.use({ javaScriptEnabled: false });
  test('all five reflections, four phases, ten objections and three outcomes are readable', async ({ page }) => {
    await page.goto('/practice/');
    await expect(page.locator('.reflections li')).toHaveCount(5);
    await expect(page.locator('.rhythm li')).toHaveCount(4);
    await expect(page.locator('#timer')).toBeHidden();
    await expect(page.getByText('Where did I err?', { exact: false }).last()).toBeVisible();
    await page.goto('/questions/');
    await expect(page.locator('.inquiries summary')).toHaveCount(10);
    await expect(page.locator('#rule-results .outcome:visible')).toHaveCount(3);
    await page.locator('#question-10 summary').click();
    await expect(page.locator('#question-10 dd').last()).toBeVisible();
  });
});
