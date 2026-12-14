import { test, expect } from '@playwright/test';

test('five-minute practice reaches the proper phases, pauses, resumes, and resets', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 3, 15, 9, 0) });
  await page.goto('/rituals/?session=act#timer');
  await expect(page.locator('#session')).toHaveValue('act');
  await expect(page.locator('#reflection')).toHaveText('What is the best move available now? Which impulse is getting in the way?');
  const control = page.getByRole('button', { name: 'Start', exact: true });
  await control.focus();
  await page.keyboard.press('Enter');
  await page.clock.fastForward(60000);
  await expect(page.locator('#phase-name')).toHaveText('Phase 2 of 4 · Compute');
  await expect(page.locator('#clock')).toHaveText('04:00');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.locator('#phase-name')).toHaveText('Paused · Phase 2 of 4 · Compute');
  await page.clock.fastForward(110000);
  await expect(page.locator('#clock')).toHaveText('04:00');
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.clock.fastForward(120000);
  await expect(page.locator('#phase-name')).toContainText('Algorithm');
  await page.clock.fastForward(60000);
  await expect(page.locator('#phase-name')).toContainText('Act');
  await expect(page.locator('#phase-prompt')).toContainText('Start the next move');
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
  await page.goto('/rituals/');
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
    await page.goto('/rituals/');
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
    await page.goto('/rituals/');
    await expect(page.locator('#mark')).toBeVisible();
    await expect(page.locator('#mark')).not.toBeChecked();
    expect(await page.evaluate(() => localStorage.getItem('solism.practice.checkmarks.v1'))).toBeNull();
  });

  test('blocked storage preserves a usable timer and temporary marks', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    });
    await page.goto('/rituals/?session=review');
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
    await page.goto('/rituals/');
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

test.describe('static reading', () => {
  test.use({ javaScriptEnabled: false });
  test('all five reflections and four phases are readable', async ({ page }) => {
    await page.goto('/rituals/');
    await expect(page.locator('.reflections li')).toHaveCount(5);
    await expect(page.locator('.rhythm li')).toHaveCount(4);
    await expect(page.locator('#timer')).toBeHidden();
    await expect(page.getByText('What did I expect, what happened,', { exact: false }).last()).toBeVisible();
  });
});

for (const id of ['plan', 'see-clearly', 'master-yourself', 'act', 'review']) {
  test(`the ${id} ritual reaches every scheduled boundary`, async ({ page }) => {
    const start = new Date('2026-04-15T10:00:00Z');
    await page.clock.install({ time: start });
    await page.clock.pauseAt(start);
    await page.goto('/rituals/?session=' + id + '#timer');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    let elapsed = 0;
    for (const step of [
      { at: 0, label: 'Phase 1 of 4 · Data', clock: '05:00' },
      { at: 59999, label: 'Phase 1 of 4 · Data', clock: '04:01' },
      { at: 60000, label: 'Phase 2 of 4 · Compute', clock: '04:00' },
      { at: 179999, label: 'Phase 2 of 4 · Compute', clock: '02:01' },
      { at: 180000, label: 'Phase 3 of 4 · Algorithm', clock: '02:00' },
      { at: 239999, label: 'Phase 3 of 4 · Algorithm', clock: '01:01' },
      { at: 240000, label: 'Phase 4 of 4 · Act', clock: '01:00' },
      { at: 299999, label: 'Phase 4 of 4 · Act', clock: '00:01' },
      { at: 300000, label: 'Session complete', clock: '00:00' },
    ]) {
      if (step.at > elapsed) await page.clock.fastForward(step.at - elapsed);
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await expect(page.locator('#phase-name')).toHaveText(step.label);
      await expect(page.locator('#clock')).toHaveText(step.clock);
      elapsed = step.at;
    }
  });
}
