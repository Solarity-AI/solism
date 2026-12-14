import { expect, test } from '@playwright/test';

const chapters = ['the-universe-learns', 'solarity-and-knowledge', 'clarity-self-mastery-and-execution', 'the-purpose-of-power',
  'self-love-loyalty-and-justice', 'brotherhood-and-leadership', 'the-empire-and-the-economy', 'godhood-and-eternal-play'];

for (const width of [360, 1536, 2560]) {
  test(`every chapter opens alike at ${width}px: rail on the title's edge, one title-to-rule gap, one epigraph width`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const seen = [];
    for (const slug of chapters) {
      await page.goto(`/codex/${slug}/`);
      await page.evaluate(() => document.fonts.ready);
      const box = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const title = document.querySelector('.book-page h1');
        return {
          rail: rect('.book-rail a').left, title: rect('.book-page h1').left, column: rect('.chapter-copy').left,
          gap: Math.round(rect('.chapter-head').bottom - rect('.book-page h1').bottom),
          epigraph: Math.round(rect('.quotation--epigraph').width),
          titleFits: title.scrollWidth <= title.clientWidth,
        };
      });
      expect(Math.abs(box.rail - box.title), slug).toBeLessThan(1);
      expect(Math.abs(box.column - box.title), slug).toBeLessThan(1);
      expect(box.titleFits, slug).toBe(true);
      seen.push(box);
    }
    expect(new Set(seen.map(box => box.gap)).size).toBe(1);
    expect(new Set(seen.map(box => box.epigraph)).size).toBe(1);
  });
}

test('the Codex contents title stays on 1 or 2 lines on a wide monitor', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.goto('/codex/');
  await page.evaluate(() => document.fonts.ready);
  const lines = await page.locator('.edition-front h1').evaluate(title =>
    Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)));
  expect(lines).toBeLessThanOrEqual(2);
  await expect(page.locator('.chapter-list > li')).toHaveCount(8);
});

for (const width of [1536, 2560]) {
  test(`no Origins text block runs wider than 64ch of its own type at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await page.goto('/about/');
    await page.evaluate(() => document.fonts.ready);
    // Open the closed reference cards so their descriptions are laid out and measured too.
    await page.evaluate(() => document.querySelectorAll('.origins details').forEach(details => { details.open = true; }));
    const blocks = await page.locator('.about-copy').evaluate(copy => [copy, ...copy.querySelectorAll('p, dd, li')].map(block => {
      const probe = document.createElement('span');
      probe.textContent = '0'.repeat(64);
      probe.style.position = 'absolute';
      probe.style.whiteSpace = 'nowrap';
      block.append(probe);
      const measure = probe.getBoundingClientRect().width;
      probe.remove();
      const style = getComputedStyle(block);
      const text = block.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
      return { block: `${block.tagName.toLowerCase()}.${block.className} ${block.textContent.trim().slice(0, 40)}`, text, measure };
    }));
    expect(blocks.length).toBeGreaterThan(10);
    for (const { block, text, measure } of blocks) expect(text, block).toBeLessThanOrEqual(measure + 1);
  });
}
