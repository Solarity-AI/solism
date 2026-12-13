import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path/posix';
import { load } from 'cheerio';

const origin = 'https://solism.solarityai.com';
const output = new URL('../dist/', import.meta.url);
const chapters = readdirSync(new URL('../src/content/codex/', import.meta.url))
  .filter(name => name.endsWith('.md')).map(name => name.slice(0, -3));
const pages = ['/', '/codex/', '/codex/read-all/', '/questions/', '/practice/', '/about/', '/quotes/',
  ...chapters.map(slug => `/codex/${slug}/`)];
const file = path => new URL(path.replace(/^\//, ''), output);
const document = path => load(readFileSync(file(path.endsWith('/') ? path + 'index.html' : path), 'utf8'));

test('every published page has a distinct title, description, heading and canonical address', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const path of pages) {
    const $ = document(path);
    assert.equal($('h1').length, 1, path);
    assert.equal($('main').length, 1, path);
    assert.equal($('html').attr('lang'), 'en');
    assert.equal($('link[rel=canonical]').attr('href'), origin + path);
    const description = $('meta[name=description]').attr('content');
    assert.ok(description?.trim(), path);
    descriptions.add(description);
    titles.add($('title').text());
  }
  assert.equal(pages.length, 15);
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
});

test('share previews identify the complete book, its individual chapters and their permanent addresses', () => {
  const types = new Map(chapters.map(slug => [`/codex/${slug}/`, 'article']));
  types.set('/codex/read-all/', 'book');
  for (const path of pages) {
    const $ = document(path);
    assert.equal($('meta[property="og:type"]').attr('content'), types.get(path) ?? 'website', path);
    assert.equal($('meta[property="og:url"]').attr('content'), origin + path);
    assert.equal($('meta[property="og:title"]').attr('content'), $('title').text());
  }
});

test('every internal link, anchor and page resource resolves in the built edition', () => {
  for (const path of [...pages, '/404.html']) {
    const $ = document(path);
    const anchors = $('[id]').map((_, el) => $(el).attr('id')).get();
    assert.equal(new Set(anchors).size, anchors.length, `duplicate id in ${path}`);
    for (const el of $('a[href], link[href], img[src], script[src], source[src]').toArray()) {
      const value = $(el).attr('href') ?? $(el).attr('src');
      const url = new URL(value, origin + path);
      if (url.origin !== origin) continue;
      let dest = url.pathname;
      const asset = file(dest);
      assert.ok(existsSync(asset), `${path} links to missing ${value}`);
      if (statSync(asset).isDirectory()) dest = join(dest, 'index.html');
      assert.ok(existsSync(file(dest)), dest);
      if (url.hash) {
        const id = decodeURIComponent(url.hash.slice(1));
        assert.ok(document(dest)('[id]').toArray().some(el => el.attribs.id === id), `${path} links to missing ${value}`);
      }
    }
  }
});

test('all eight complete chapters appear identically in both reading views', () => {
  assert.equal(chapters.length, 8);
  const all = document('/codex/read-all/');
  const contents = document('/codex/');
  const orderedSlugs = [
    'the-universe-learns', 'solarity-and-knowledge', 'clarity-self-mastery-and-execution',
    'the-purpose-of-power', 'self-love-loyalty-and-justice', 'brotherhood-and-leadership',
    'the-empire-and-the-economy', 'godhood-and-eternal-play',
  ];
  assert.deepEqual(all('article').map((_, article) => article.attribs.id).get(), orderedSlugs);
  for (const [index, slug] of orderedSlugs.entries()) {
    const path = `/codex/${slug}/`;
    const $ = document(path);
    assert.ok(contents(`a[href="${path}"]`).length, path);
    const article = $(`article[id="${slug}"]`);
    const combined = all(`article[id="${slug}"]`);
    assert.equal(article.length, 1);
    assert.equal(combined.length, 1);
    const paragraphs = article.find('.chapter-copy p').map((_, el) => $(el).text().trim()).get();
    assert.deepEqual(paragraphs, combined.find('.chapter-copy p').map((_, el) => all(el).text().trim()).get(), slug);
    const words = paragraphs.join(' ').split(/\s+/).length;
    assert.ok(words >= 150 && words <= 250, slug);
    assert.match(paragraphs.at(-1), /\?$/, slug);
    assert.equal(all(`a[href="#${slug}"]`).length, 1);
    if (index > 0) assert.equal(article.find('[rel=prev]').attr('href'), `/codex/${orderedSlugs[index - 1]}/`);
    if (index < orderedSlugs.length - 1) assert.equal(article.find('[rel=next]').attr('href'), `/codex/${orderedSlugs[index + 1]}/`);
  }
});

test('sitemap covers the reading routes and the social image has the promised dimensions', () => {
  const sitemap = load(readFileSync(file('sitemap.xml')), { xmlMode: true });
  assert.deepEqual(sitemap('loc').map((_, el) => sitemap(el).text()).get().sort(), pages.map(path => origin + path).sort());
  assert.match(readFileSync(file('robots.txt'), 'utf8'), /Sitemap: https:\/\/solism\.solarityai\.com\/sitemap\.xml/);
  const png = readFileSync(file('social.png'));
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test('critical questions cite the numbered chapters and resources they discuss', () => {
  const $ = document('/questions/');
  const links = $('.inquiries .chapter-link');
  assert.equal(links.length, 10);
  for (const link of links.toArray()) {
    const chapter = document($(link).attr('href'));
    const number = Number(chapter('article > header .eyebrow').text().match(/Chapter (\d+)/)?.[1]);
    assert.ok(number > 0);
    const title = chapter('h1').text().trim();
    assert.equal($(link).text().trim(), `Read chapter ${number} · ${title}\u00a0→`);
  }

  const example = $('#leadership-example').closest('details');
  assert.equal(example.find('summary h2').text(), 'Who governs when nobody leads every metric?');
  const reference = $('.reference a');
  assert.equal(reference.attr('href'), 'https://plato.stanford.edu/entries/determinism-causal/#Int');
  assert.equal(reference.closest('details').find('summary h2').text(), 'Would a deterministic universe be predictable to a finite mind?');
});
