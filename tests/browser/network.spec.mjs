import { expect, test } from '@playwright/test';

test('reading and practice load without external requests or analytics beacons', async ({ page, baseURL }) => {
  const origin = new URL(baseURL).origin;
  const unexpected = [];

  page.on('request', request => {
    const url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return;
    if (url.origin !== origin || url.pathname === '/cdn-cgi/rum') {
      unexpected.push({ host: url.host, path: url.pathname });
    }
  });

  for (const route of ['/', '/codex/the-universe-learns/', '/practice/', '/questions/', '/about/']) {
    const response = await page.goto(route, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
  }

  await page.goto('about:blank');
  expect(unexpected).toEqual([]);
});
