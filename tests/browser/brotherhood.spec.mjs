import { expect, test } from '@playwright/test';

const headings = ['What did I teach him for?', 'What do I owe my teacher?', 'Whose work holds up?'];

test('the perspective switcher shows one perspective at a time by mouse and keyboard', async ({ page }) => {
  await page.goto('/brotherhood/');
  const switcher = page.getByRole('navigation', { name: 'Choose a perspective' });
  await expect(page.getByRole('heading', { name: headings[0] })).toBeVisible();
  await expect(page.getByRole('heading', { name: headings[1] })).toBeHidden();
  await switcher.getByRole('link', { name: 'The pupil' }).click();
  await expect(page.getByRole('heading', { name: headings[1] })).toBeVisible();
  await expect(page.getByRole('heading', { name: headings[0] })).toBeHidden();
  await expect(switcher.getByRole('link', { name: 'The pupil' })).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(switcher.getByRole('link', { name: 'The brothers' })).toBeFocused();
  await expect(page.getByRole('heading', { name: headings[2] })).toBeVisible();
  await page.keyboard.press('Home');
  await expect(page.getByRole('heading', { name: headings[0] })).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  for (const heading of headings) await expect(page.getByRole('heading', { name: heading })).toBeVisible();
});

test('a perspective address opens that perspective and the actions reach the code and Chapter 6', async ({ page }) => {
  await page.goto('/brotherhood/#brothers');
  await expect(page.getByRole('heading', { name: headings[2] })).toBeVisible();
  await page.getByRole('link', { name: 'Read the code' }).click();
  await expect(page.getByRole('heading', { name: 'The brothers’ code' })).toBeInViewport();
  await page.locator('.bh-actions').getByRole('link', { name: 'Read Chapter 6' }).click();
  await expect(page).toHaveURL(/\/codex\/brotherhood-and-leadership\/$/);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every perspective and leadership answer is readable', async ({ page }) => {
    await page.goto('/brotherhood/');
    for (const heading of headings) await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await page.getByRole('link', { name: 'The brothers', exact: true }).click();
    await expect(page).toHaveURL(/#brothers$/);
    await expect(page.getByText('Chapter 6 requires leadership on every measure')).toBeVisible();
    await page.getByText('Who may take part').click();
    await expect(page.getByText('The proposed fellowship is voluntary and male.')).toBeVisible();
  });
});

for (const width of [320, 390, 768, 1060, 1440]) {
  test(`the opening spread puts title and actions first and fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/brotherhood/');
    const actions = await page.locator('.bh-actions').boundingBox();
    const plate = await page.locator('.bh-plate').boundingBox();
    if (width < 861) expect(actions.y).toBeLessThan(plate.y);
    else expect(actions.x).toBeLessThan(plate.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('only deliberate navigation can open the invitation following the code', async ({ page }) => {
  const telegramRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).hostname === 't.me') telegramRequests.push(request.url());
  });
  await page.goto('/brotherhood/');
  const invitation = page.locator('#code + section');
  await expect(invitation.getByRole('heading', { name: 'Solarity Brotherhood', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Join on Telegram', exact: true })).toHaveCount(1);
  await expect(invitation.getByRole('link', { name: 'Join on Telegram' })).toHaveAttribute('href', 'https://t.me/solarity_brotherhood');
  expect(telegramRequests).toEqual([]);
});
