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
  expect(routes).toEqual(expect.arrayContaining(['/codex/read-all/', '/rituals/', '/brotherhood/', '/principles/']));

  // networkidle waits at least 500 ms per route. Give each page its own
  // allowance as the catalog grows and keep checking every published route.
  test.setTimeout(30_000 + 2_000 * routes.length);
  for (const route of routes) {
    const response = await page.goto(route, { waitUntil: 'networkidle' });
    expect(response?.status(), route).toBe(200);
    if (route === '/rituals/') {
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await page.getByRole('checkbox').check();
    }
    if (route === '/brotherhood/') {
      await page.getByRole('link', { name: 'The pupil', exact: true }).click();
    }
  }

  await page.goto('about:blank');
  expect(unexpected).toEqual([]);
});
