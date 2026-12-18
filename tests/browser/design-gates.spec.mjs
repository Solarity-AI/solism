import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parseColour, bannedFamily, screenshotShares, saturatedShare } from '../support/colour.mjs';

// Night Edition design gates, measured on the rendered pages at 1536x960, 2560x1440 and 360x780.
// SOLISM_GATE_PAGES narrows a local run to some pages, comma-separated (for example `/rituals/,/about/`).
const allPages = [
  '/', '/principles/', '/codex/', '/codex/the-universe-learns/', '/codex/read-all/',
  '/rituals/', '/brotherhood/', '/about/', '/quotes/', '/quotes/selected/',
  '/comparisons/closest-philosophies/', '/missing-page/',
  '/library/', '/library/mythology/', '/library/pop-culture/franchises/', '/library/concepts/',
  '/lab/', '/lab/psychic/', '/lab/consciousness/', '/lab/cognitive/', '/lab/methods/', '/lab/results/',
  '/search/',
];
const pages = process.env.SOLISM_GATE_PAGES?.split(',') ?? allPages;
const strictList = [
  '/', '/principles/', '/codex/', '/codex/the-universe-learns/', '/codex/read-all/',
  '/brotherhood/', '/about/', '/quotes/', '/quotes/selected/',
  '/comparisons/closest-philosophies/', '/missing-page/',
];
const strictPages = process.env.SOLISM_GATE_PAGES ? pages.filter(p => strictList.includes(p)) : strictList;
const views = [{ width: 1536, height: 960 }, { width: 2560, height: 1440 }, { width: 360, height: 780 }];

const NIGHT_TOKENS = new Set([
  'rgb(10, 18, 48)',
  'rgb(14, 24, 56)',
  'rgb(36, 49, 95)',
  'rgb(58, 74, 133)',
  'rgb(127, 149, 214)',
  'rgb(238, 242, 251)',
  'rgb(169, 182, 214)',
  'rgb(240, 192, 104)',
  'rgb(246, 208, 138)',
]);
const LAB_STIM_TOKENS = new Set(['rgb(70, 177, 255)', 'rgb(255, 207, 51)']);

// The fade-in on load blends colours for a moment: measure the settled page.
test.use({ reducedMotion: 'reduce' });

for (const view of views) {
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
      const png = await page.screenshot({ animations: 'disabled' });
      const shares = screenshotShares(png);
      expect(shares.nearWhite, `${path} near-white share of the first screen`).toBeLessThan(5);
      expect(shares.banned, `${path} brown, red or pink share of the first screen`).toBeLessThan(0.5);
    }
  });

  test(`G1, G4, G5: night blue, accent under 5% and one accent hue at ${view.width}px`, async ({ page }) => {
    await page.setViewportSize(view);
    for (const path of pages) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      // G1: the page is night blue
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bg, `${path} body background`).toBe('rgb(10, 18, 48)');
      // G4 and G5: accent under 5% of the first screen, one accent hue (15-75 deg = bins 1 and 2)
      const png = await page.screenshot({ animations: 'disabled' });
      const sat = saturatedShare(png);
      expect(sat.share, `${path} saturated share at ${view.width}px`).toBeLessThan(5.0);
      for (let bin = 0; bin < 12; bin++) {
        if (bin === 1 || bin === 2) continue;
        expect(sat.bins[bin], `${path} saturated hue bin ${bin} at ${view.width}px`).toBeLessThan(0.3);
      }
    }
  });

  test(`G2, G3, G10: token colours, no glow/gradient/round shapes, min 14px text at ${view.width}px`, async ({ page }) => {
    await page.setViewportSize(view);
    for (const path of strictPages) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const report = await page.evaluate(() => {
        const colours = [];
        const shapes = [];
        const smallText = [];
        for (const node of document.querySelectorAll('body, body *')) {
          if (node.closest('details:not([open]) > :not(summary)')) continue;
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const box = node.getBoundingClientRect();
          if (box.width <= 0 || box.height <= 0) continue;
          if (node.classList?.contains('visually-hidden') || node.closest('.visually-hidden')) continue;
          const label = node.tagName.toLowerCase() + (node.className && typeof node.className === 'string' ? '.' + node.className.trim().split(/\s+/)[0] : '');
          const isLabWord = Boolean(node.closest('.lab-word'));

          // G2: painted colours
          const checks = [['color', style.color], ['backgroundColor', style.backgroundColor]];
          for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
            if (parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== 'none') {
              checks.push([`border${side}Color`, style[`border${side}Color`]]);
            }
          }
          if (parseFloat(style.outlineWidth) > 0 && style.outlineStyle !== 'none') {
            checks.push(['outlineColor', style.outlineColor]);
          }
          for (const [prop, val] of checks) colours.push([label, prop, val, isLabWord]);

          // G3: no glow, gradient, filter, backdropFilter, or corner radius > 2px
          if (style.boxShadow && style.boxShadow !== 'none') shapes.push(`${label} boxShadow=${style.boxShadow}`);
          if (!node.matches('img[src$="sunrise.svg"]') && style.backgroundImage && style.backgroundImage.includes('gradient')) {
            shapes.push(`${label} backgroundImage=${style.backgroundImage}`);
          }
          if (style.filter && style.filter !== 'none') shapes.push(`${label} filter=${style.filter}`);
          if (style.backdropFilter && style.backdropFilter !== 'none') shapes.push(`${label} backdropFilter=${style.backdropFilter}`);
          for (const corner of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']) {
            const r = parseFloat(style[corner]);
            if (r > 2) shapes.push(`${label} ${corner}=${style[corner]}`);
          }

          // G10: no direct text node under 14px
          const hasDirectText = [...node.childNodes].some(c => c.nodeType === Node.TEXT_NODE && c.textContent.trim().length > 0);
          if (hasDirectText) {
            const fs = parseFloat(style.fontSize);
            if (fs < 14) smallText.push(`${label} fontSize=${fs}px`);
          }
        }
        return { colours, shapes, smallText };
      });

      const badColours = new Set();
      for (const [label, prop, val, isLabWord] of report.colours) {
        const parsed = parseColour(val);
        if (parsed[3] === 0) continue;
        if (parsed[3] < 1) {
          badColours.add(`${label} ${prop}=${val} (translucent)`);
          continue;
        }
        if (!NIGHT_TOKENS.has(val) && !(isLabWord && LAB_STIM_TOKENS.has(val))) {
          badColours.add(`${label} ${prop}=${val}`);
        }
      }
      expect([...badColours], `${path} G2 colours at ${view.width}px`).toEqual([]);
      expect(report.shapes, `${path} G3 shape/effects at ${view.width}px`).toEqual([]);
      expect(report.smallText, `${path} G10 min 14px text at ${view.width}px`).toEqual([]);
    }
  });
}

test('G6: titles are Cormorant, text is Source Serif, controls are Bricolage', async ({ page }) => {
  const firstFamily = (fontFamily) => fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
  await page.setViewportSize({ width: 1536, height: 960 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const home = await page.evaluate(() => ({
    title: getComputedStyle(document.querySelector('#home-title')).fontFamily,
    lead: getComputedStyle(document.querySelector('.opening .lead')).fontFamily,
    navs: [...document.querySelectorAll('.nav-link')].map(el => ({ f: getComputedStyle(el).fontFamily, w: getComputedStyle(el).fontWeight })),
    buttons: [...document.querySelectorAll('.button')].map(el => ({ f: getComputedStyle(el).fontFamily, w: getComputedStyle(el).fontWeight })),
  }));
  expect(firstFamily(home.title)).toBe('Cormorant');
  expect(firstFamily(home.lead)).toBe('Source Serif 4');
  expect(home.navs.length).toBeGreaterThan(0);
  for (const item of home.navs) {
    expect(firstFamily(item.f)).toBe('Bricolage Grotesque');
    expect(item.w).toBe('500');
  }
  expect(home.buttons.length).toBeGreaterThan(0);
  for (const item of home.buttons) {
    expect(firstFamily(item.f)).toBe('Bricolage Grotesque');
    expect(item.w).toBe('500');
  }

  await page.goto('/codex/');
  await page.evaluate(() => document.fonts.ready);
  const codex = await page.evaluate(() => ({
    h1: getComputedStyle(document.querySelector('h1')).fontFamily,
    lead: getComputedStyle(document.querySelector('.band-lead')).fontFamily,
  }));
  expect(firstFamily(codex.h1)).toBe('Cormorant');
  expect(firstFamily(codex.lead)).toBe('Source Serif 4');

  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const toggle = await page.evaluate(() => getComputedStyle(document.querySelector('.nav-compact-toggle')).fontFamily);
  expect(firstFamily(toggle)).toBe('Bricolage Grotesque');
});

test('G7: the home title is at least 5 times the lede size at 1536 px', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 960 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const ratio = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.querySelector('#home-title')).fontSize)
    / parseFloat(getComputedStyle(document.querySelector('.opening .lead')).fontSize));
  expect(ratio).toBeGreaterThanOrEqual(5);
});

test('G8: sections breathe', async ({ page }) => {
  for (const view of views) {
    await page.setViewportSize(view);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const gaps = await page.evaluate(() => {
      const sections = [...document.querySelectorAll('main > section')];
      const textBounds = (section) => {
        let top = Infinity, bottom = -Infinity;
        for (const el of section.querySelectorAll('*')) {
          if (el.closest('details:not([open]) > :not(summary)')) continue;
          if (el.classList?.contains('visually-hidden') || el.closest('.visually-hidden')) continue;
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const hasText = [...el.childNodes].some(c => c.nodeType === Node.TEXT_NODE && c.textContent.trim().length > 0);
          if (!hasText) continue;
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;
          top = Math.min(top, r.top + scrollY);
          bottom = Math.max(bottom, r.bottom + scrollY);
        }
        return { top, bottom };
      };
      const bounds = sections.map(textBounds);
      const out = [];
      for (let i = 0; i < bounds.length - 1; i++) {
        out.push({ pair: `${i + 1}-${i + 2}`, gap: Math.round(bounds[i + 1].top - bounds[i].bottom) });
      }
      return out;
    });
    expect(gaps.length).toBeGreaterThanOrEqual(3);
    for (const { pair, gap } of gaps) {
      if (view.width === 360) {
        expect(gap, `Home sections ${pair} at 360px`).toBeGreaterThanOrEqual(64);
      } else {
        expect(gap, `Home sections ${pair} at ${view.width}px`).toBeGreaterThanOrEqual(96);
        expect(gap, `Home sections ${pair} at ${view.width}px`).toBeLessThanOrEqual(240);
      }
    }
  }
});

test('G9: the first screen is not zoomed in', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 960 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const homeNext = await page.evaluate(() => document.querySelector('#journey-title').getBoundingClientRect().top);
  expect(homeNext, 'Home #journey-title top').toBeLessThan(960);

  await page.goto('/codex/');
  await page.evaluate(() => document.fonts.ready);
  const thirdChapter = await page.evaluate(() => document.querySelectorAll('.chapter-list > li')[2].getBoundingClientRect().top);
  expect(thirdChapter, 'Codex 3rd chapter top').toBeLessThan(960);
});

test('text meets the enhanced (AAA) contrast level on every page type', async ({ page }) => {
  test.slow();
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
