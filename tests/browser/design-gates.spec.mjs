import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parseColour, distance, bannedFamily, screenshotShares } from '../support/colour.mjs';

// The owner's colour rules for Solar Horizon v2, measured on the rendered pages:
// a night-blue page that is never white, no brown, red or pink, every coloured surface clearly
// different from the page and from the surfaces beside it, and AAA text contrast.
// SOLISM_GATE_PAGES narrows a local run to some pages, comma-separated (for example `/rituals/,/about/`).
const pages = process.env.SOLISM_GATE_PAGES?.split(',') ?? ['/', '/principles/', '/codex/', '/codex/the-universe-learns/', '/rituals/', '/brotherhood/', '/about/',
  '/quotes/', '/quotes/selected/', '/comparisons/closest-philosophies/', '/missing-page/'];
const views = [{ width: 1536, height: 960 }, { width: 2560, height: 1440 }, { width: 360, height: 780 }];
const neighbourGap = 48;

// The fade-in on load blends colours for a moment: measure the settled page.
test.use({ reducedMotion: 'reduce' });

for (const view of views) {
  test(`coloured surfaces differ from the page and from their neighbours at ${view.width}px`, async ({ page }) => {
    await page.setViewportSize(view);
    const closest = { page: Infinity, neighbour: Infinity };
    for (const path of pages) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const { canvas, surfaces } = await page.evaluate(() => {
        const visible = [...document.querySelectorAll('[data-hue]')].filter(node => {
          const box = node.getBoundingClientRect();
          return box.width > 0 && box.height > 0 && !node.closest('details:not([open]) > :not(summary)');
        });
        return {
          canvas: getComputedStyle(document.body).backgroundColor,
          surfaces: visible.map((node, index) => {
            const box = node.getBoundingClientRect();
            const parent = node.parentElement?.closest('[data-hue]');
            // A surface is a solid colour or a same-hue gradient: every colour it paints is measured.
            const style = getComputedStyle(node);
            const fills = style.backgroundImage.match(/rgba?\([^)]+\)/g) ?? [style.backgroundColor];
            return { hue: node.dataset.hue, fills, parent: parent ? visible.indexOf(parent) : -1,
              index, left: box.left, right: box.right, top: box.top + scrollY, bottom: box.bottom + scrollY };
          }),
        };
      });
      const page_ = parseColour(canvas);
      expect(bannedFamily(page_), `${path} page background`).toBeNull();
      const apart = (first, second) => Math.min(...first.flatMap(a => second.map(b => distance(parseColour(a), parseColour(b)))));
      for (const surface of surfaces) {
        for (const fill of surface.fills) expect(parseColour(fill)[3], `${path} [data-hue=${surface.hue}] is opaque`).toBe(1);
        const fromPage = apart(surface.fills, [canvas]);
        closest.page = Math.min(closest.page, fromPage);
        expect(fromPage, `${path} [data-hue=${surface.hue}] against the page`).toBeGreaterThanOrEqual(12);
      }
      for (const first of surfaces) {
        for (const second of surfaces.slice(first.index + 1)) {
          const nested = second.parent === first.index || first.parent === second.index;
          const siblings = first.parent === second.parent;
          const besides = first.top < second.bottom && second.top < first.bottom
            && Math.max(first.left, second.left) - Math.min(first.right, second.right) <= neighbourGap;
          const stacked = first.left < second.right && second.left < first.right
            && Math.max(first.top, second.top) - Math.min(first.bottom, second.bottom) <= neighbourGap;
          if (!nested && !(siblings && (besides || stacked))) continue;
          const between = apart(first.fills, second.fills);
          closest.neighbour = Math.min(closest.neighbour, between);
          expect(between,
            `${path} ${first.hue} next to ${second.hue} (${Math.round(first.left)},${Math.round(first.top)} and ${Math.round(second.left)},${Math.round(second.top)})`)
            .toBeGreaterThanOrEqual(20);
        }
      }
    }
    test.info().annotations.push({ type: 'closest colours', description: `surface to page ${closest.page.toFixed(1)}, neighbouring surfaces ${closest.neighbour.toFixed(1)}` });
    console.log(`design gate ${view.width}px: closest surface to page ${closest.page.toFixed(1)}, closest neighbouring surfaces ${closest.neighbour.toFixed(1)}`);
  });

  test(`no page is near-white, brown, red or pink at ${view.width}px`, async ({ page }) => {
    await page.setViewportSize(view);
    for (const path of pages) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const painted = await page.evaluate(() => {
        const found = [];
        for (const node of document.querySelectorAll('body, body *')) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const name = node.tagName.toLowerCase() + (node.className && typeof node.className === 'string' ? '.' + node.className.split(' ')[0] : '');
          found.push([name, 'color', style.color], [name, 'background', style.backgroundColor]);
          if (parseFloat(style.borderTopWidth)) found.push([name, 'border', style.borderTopColor]);
          if (parseFloat(style.borderLeftWidth)) found.push([name, 'border', style.borderLeftColor]);
        }
        return found;
      });
      const offenders = new Set();
      for (const [name, property, value] of painted) {
        const colour = parseColour(value);
        if (colour[3] === 0) continue;
        const family = bannedFamily(colour);
        if (family) offenders.add(`${name} ${property} ${value}: ${family}`);
      }
      expect([...offenders], path).toEqual([]);
      const shares = screenshotShares(await page.screenshot({ animations: 'disabled' }));
      expect(shares.nearWhite, `${path} near-white share of the first screen`).toBeLessThan(5);
      expect(shares.banned, `${path} brown, red or pink share of the first screen`).toBeLessThan(0.5);
    }
  });
}

test('text meets the enhanced (AAA) contrast level on every page type', async ({ page }) => {
  for (const view of [views[0], views[2]]) {
    await page.setViewportSize(view);
    for (const path of pages) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const report = await new AxeBuilder({ page }).withRules(['color-contrast-enhanced']).analyze();
      expect(report.violations.flatMap(v => v.nodes.map(n => `${n.target} ${n.any[0]?.message ?? ''}`)), `${path} at ${view.width}px`).toEqual([]);
    }
  }
});
