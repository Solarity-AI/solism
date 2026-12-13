import { expect, test } from '@playwright/test';
import { load } from 'cheerio';

test('reading and practice load without external requests or analytics beacons', async ({ page, request, baseURL }) => {
  const origin = new URL(baseURL).origin;
  const unexpected = [];

  page.on('request', request => {
    const url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return;
    if (url.origin !== origin || url.pathname === '/cdn-cgi/rum') {
      unexpected.push({ host: url.host, path: url.pathname });
    }
  });

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const xml = load(await sitemap.text(), { xmlMode: true });
  const routes = xml('url > loc').map((_, el) => new URL(xml(el).text()).pathname).get();
  expect(routes).toEqual(expect.arrayContaining(['/codex/read-all/', '/practice/', '/questions/']));

  for (const route of routes) {
    const response = await page.goto(route, { waitUntil: 'networkidle' });
    expect(response?.status(), route).toBe(200);
    if (route === '/practice/') {
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await page.getByRole('checkbox').check();
    }
    if (route === '/questions/') {
      await page.locator('#example-link').click();
      await page.getByRole('combobox').selectOption('equal');
    }
  }

  await page.goto('about:blank');
  expect(unexpected).toEqual([]);
});
