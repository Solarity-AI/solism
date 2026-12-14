import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path/posix';
import { fileURLToPath } from 'node:url';
import { load } from 'cheerio';

const origin = 'https://solism.solarityai.com';
const output = new URL('../dist/', import.meta.url);
const chapters = readdirSync(new URL('../src/content/codex/', import.meta.url))
  .filter(name => name.endsWith('.md')).map(name => name.slice(0, -3));
const comparisons = ['closest-philosophies', 'closest-religions', 'closest-historical-figures',
  'opposing-philosophies', 'opposing-religions', 'opposing-historical-figures'].map(slug => `/comparisons/${slug}/`);
// 23 canonical routes: the 15 of the reviewed baseline minus Questions, plus Principles, Brotherhood,
// six comparisons and Selected Quotes. Practice became Rituals, so that rename changes no count.
const baseline = ['/', '/principles/', '/codex/', '/codex/read-all/', '/rituals/', '/brotherhood/', '/about/', '/quotes/',
  '/quotes/selected/', ...comparisons, ...chapters.map(slug => `/codex/${slug}/`)];
const taxonomy = JSON.parse(readFileSync(new URL('../docs/solism/taxonomy.json',import.meta.url),'utf8'));
const panels = taxonomy.masthead.filter(i=>i.disclosure);
const pages=[...baseline,'/search/','/library/','/library/concepts/',...taxonomy.sections.map(s=>s.path),
  ...taxonomy.sections.flatMap(s=>s.categories.filter(g=>existsSync(new URL('.'+g.path+'index.html',output))).map(g=>g.path)),
  '/lab/','/lab/psychic/','/lab/consciousness/','/lab/cognitive/','/lab/methods/'];
const builtPages = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
  ? builtPages(join(dir, entry.name)) : entry.name.endsWith('.html') ? [join(dir, entry.name)] : []);
const file = path => new URL(path.replace(/^\//, ''), output);
const cache = new Map();
function document(path) {
  const key=path.endsWith('/') ? path+'index.html' : path;
  if (!cache.has(key)) cache.set(key,load(readFileSync(file(key),'utf8')));
  return cache.get(key);
}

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
  assert.equal(baseline.length, 23);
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
    assert.equal($('meta[property="og:image"]').attr('content'), origin + '/social.png', path);
    assert.equal($('meta[property="og:image:type"]').attr('content'), 'image/png', path);
    assert.equal($('meta[name="twitter:image"]').attr('content'), origin + '/social.png', path);
    const description = $('meta[property="og:image:alt"]').attr('content');
    assert.ok(description?.trim(), path);
    assert.equal($('meta[name="twitter:image:alt"]').attr('content'), description, path);
  }
});

test('every internal link, anchor and page resource resolves in the built edition', () => {
  const byPage = new Map();
  function anchorIds(path) {
    const key = path.endsWith('/') ? path + 'index.html' : path;
    if (!byPage.has(key)) {
      const anchors = document(key)('[id]').toArray().map(el => el.attribs.id);
      const unique = new Set(anchors);
      assert.equal(unique.size, anchors.length, `duplicate id in ${path}`);
      byPage.set(key, unique);
    }
    return byPage.get(key);
  }
  for (const path of [...pages, '/404.html']) {
    const $ = document(path);
    anchorIds(path);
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
        assert.ok(anchorIds(dest).has(id), `${path} links to missing ${value}`);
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

test('the complete book and standalone chapters share permanent identities and reading order', () => {
  const bookPath = '/codex/read-all/';
  const $ = document(bookPath);
  const book = $('[itemscope][itemtype="https://schema.org/Book"]');
  assert.equal(book.attr('itemid'), origin + bookPath);
  assert.equal(book.find('h1[itemprop="name"]').text(), 'The Solist Codex');
  const parts = book.find('[itemprop="hasPart"]');
  assert.equal(parts.length, chapters.length);
  parts.each((index, el) => {
    const part = $(el);
    const path = '/codex/' + part.attr('id') + '/';
    const chapter = document(path)('article');
    for (const entry of [part, chapter]) {
      assert.ok(entry.is('[itemscope][itemtype="https://schema.org/Chapter"]'), path);
      assert.equal(entry.attr('itemid'), origin + path);
      assert.equal(entry.find('[itemprop="position"]').attr('content'), String(index + 1));
      assert.equal(entry.find('[itemprop="name"]').text(), chapter.find('h1').text());
    }
    assert.equal(chapter.find('link[itemprop="isPartOf"]').attr('href'), bookPath);
  });
});

test('sitemap covers the reading routes and the social image has the promised dimensions', () => {
  const sitemap = load(readFileSync(file('sitemap.xml')), { xmlMode: true });
  assert.deepEqual(sitemap('loc').map((_, el) => sitemap(el).text()).get().sort(), pages.map(path => origin + path).sort());
  assert.match(readFileSync(file('robots.txt'), 'utf8'), /Sitemap: https:\/\/solism\.solarityai\.com\/sitemap\.xml/);
  const png = readFileSync(file('social.png'));
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test('all routes accounted for, including private results and the legacy alias', () => {
  const root = fileURLToPath(output).replaceAll('\\', '/');
  const built = builtPages(root).map(path => '/' + path.slice(root.length).replace(/index\.html$/, '')).sort();
  assert.equal(document('/lab/results/')('meta[name=robots]').attr('content'),'noindex');
  assert.deepEqual(built, [...pages, '/404.html', '/practice/', '/lab/results/'].sort());
});

test('the retired Questions page is gone from pages, links and the sitemap', () => {
  assert.equal(existsSync(file('questions/index.html')), false);
  for (const path of [...pages, '/404.html']) {
    assert.equal(document(path)('a[href*="/questions/"]').length, 0, path);
  }
  assert.doesNotMatch(readFileSync(file('sitemap.xml'), 'utf8'), /questions|practice/);
});

test('the /practice/ alias forwards to /rituals/ with its query and fragment, and is not indexed', () => {
  const $ = document('/practice/');
  assert.equal($('meta[name=robots]').attr('content'), 'noindex');
  assert.equal($('link[rel=canonical]').attr('href'), origin + '/rituals/');
  assert.equal($('[data-legacy-redirect]').attr('data-legacy-redirect'), '/rituals/');
  assert.match($('noscript').html(), /url=\/rituals\//);
  assert.equal($('script[src]').length, 1);
});

test('no page carries an inline script or style that the content security policy would block', () => {
  for (const path of [...pages, '/practice/', '/404.html']) {
    const $ = document(path);
    assert.equal($('script:not([src])').length, 0, path);
    assert.equal($('style').length, 0, path);
    assert.equal($('[style]').length, 0, path);
  }
});

test('four pillars and all 29 approved destinations are present across the edition', () => {
  const expected = ['Teachings','Library','Lab','Brotherhood'];
  const dropdown=panels.flatMap(p=>p.groups.flatMap(g=>g.links.map(l=>[l.label,l.path])));
  assert.equal(dropdown.length,29);
  for (const path of [...pages, '/404.html']) {
    const $ = document(path);
    assert.equal($('.masthead .wordmark').attr('href'), '/');
    const items = $('.nav-list > .nav-item').map((_, el) => $(el).find('> a, > details > summary').first().text().trim()).get();
    assert.deepEqual(items, expected, path);
    assert.equal($('.nav-list > .nav-item > details.nav-menu').length, 3, path);
    assert.deepEqual($('.nav-panel').toArray().map(el=>$(el).find('a').length),[15,8,6]);
    assert.equal($('.masthead .nav-search').attr('href'),'/search/');
    assert.deepEqual($('.nav-panel a').map((_, el) => [[$(el).text().trim(), el.attribs.href]]).get(), dropdown, path);
    assert.deepEqual($('.nav-panel--teachings .nav-group-title').map((_, el) => $(el).text()).get(), ['Foundations','Closest','Opposing','Quotes']);
    assert.equal($('.masthead a, .masthead summary').filter((_, el) => /sign ?up|join|subscribe/i.test($(el).text())).length, 0);
  }
  const brotherhood = document('/brotherhood/');
  assert.equal(brotherhood('.nav-link[href="/brotherhood/"]').attr('aria-current'), 'page');
  const comparison = document(comparisons[0]);
  assert.ok(comparison('.nav-menu summary').first().hasClass('is-current'));
  assert.equal(comparison(`.nav-panel a[href="${comparisons[0]}"]`).attr('aria-current'), 'page');
});

test('Principles, the homepage and Chapter 5 carry the complete commitment and the approved table', () => {
  const commitment = 'Solism teaches complete acceptance of master morality and complete rejection of slave morality.';
  const $ = document('/principles/');
  const section = $('#master-morality');
  assert.equal(section.length, 1);
  assert.equal(section.find('strong').first().text(), commitment);
  assert.deepEqual(section.find('thead th').map((_, el) => $(el).text()).get(), ['Master morality', 'Slave morality']);
  assert.deepEqual(section.find('tbody tr').map((_, row) => [$(row).find('td').map((_, cell) => $(cell).text()).get()]).get(), [
    ['Self-love', 'Self-denial'], ['Independent judgment', 'Blind obedience'], ['Self-mastery', 'Submission to impulses'],
    ['Courage', 'Surrender to fear'], ['Excellence', 'Resentment of excellence'],
    ['Personal responsibility', 'Dependence on approval'], ['Creation of values', 'Unquestioned inherited values'],
  ]);
  assert.ok(section.find('a[href="/codex/self-love-loyalty-and-justice/"]').length);
  assert.doesNotMatch(section.text(), /Nietzsche/);
  assert.match($('#vision').text(), /metaphysical vision, not an empirical finding/);
  assert.equal($('#path li').length, 5);
  const home = document('/');
  assert.equal(home('.journey .doctrine strong').text(), commitment);
  assert.equal(home('.journey .doctrine a').attr('href'), '/principles/#master-morality');
  assert.equal(home('.stages li').length, 5);
  const chapter = document('/codex/self-love-loyalty-and-justice/');
  assert.equal(chapter('.chapter-copy strong').first().text(), 'complete acceptance of master morality and complete rejection of slave morality.');
  assert.match(chapter('.chapter-copy p').first().text(), /^Solism teaches complete acceptance/);
});

test('every chapter keeps its closing question and the reading ends at the Brotherhood', () => {
  const questions = chapters.map(slug => document(`/codex/${slug}/`)('.closing-question p').text().trim());
  assert.equal(questions.length, 8);
  for (const question of questions) assert.match(question, /\?$/);
  assert.equal(document('/codex/self-love-loyalty-and-justice/')('.closing-question p').text(),
    'Who gets to decide that an injury has been answered, and whose future enters the reckoning?');
  assert.equal(document('/codex/godhood-and-eternal-play/')('.chapter-turn a').last().attr('href'), '/brotherhood/');
  assert.equal(document('/codex/read-all/')('article').last().find('.continuous-links a[href="/brotherhood/"]').length, 1);
});

test('Origins keeps its address and anchors, quotes F12 and defines both moralities', () => {
  const $ = document('/about/');
  assert.equal($('h1').text(), 'Origins');
  assert.match($('title').text(), /^Origins/);
  for (const id of ['meaning', 'edition', 'glossary', 'references']) assert.equal($(`#${id}`).length, 1, id);
  assert.match($('.about-intro').text(), /sun/);
  assert.equal($('#meaning figure.quotation--feature figcaption a').attr('href'), '/quotes/#f12');
  const terms = $('#glossary dt').map((_, el) => $(el).text()).get();
  assert.deepEqual(terms.slice(terms.indexOf('Self-mastery'), terms.indexOf('Self-mastery') + 3), ['Self-mastery', 'Master morality', 'Slave morality']);
  assert.equal($('#glossary dl + p a').attr('href'), '/codex/self-love-loyalty-and-justice/');
  assert.equal($('#references a[href="https://www.gutenberg.org/files/4363/4363-h/4363-h.htm"]').length, 1);
  assert.equal($('#references a[href^="https://plato.stanford.edu/"]').length, 3);
  assert.equal($('.nav-panel a[href="/about/"]').text(), 'Origins');
  assert.doesNotMatch($('main').text(), /\bAbout Solism\b/);
});

test('Brotherhood tells the Chapter 6 story with three perspectives, the code and its leadership rules', () => {
  const $ = document('/brotherhood/');
  assert.equal($('h1').text(), 'The Brotherhood');
  assert.equal($('h1 em').text(), 'Brotherhood');
  assert.equal($('.bh-pretitle').text().replace(/\s+/g, ' ').trim(), 'Solism / A proposed fellowship');
  assert.equal($('.bh-lead').text(), 'A teacher holds back the last part of his craft. His pupil may never surpass him. What, then, has the teacher’s rank come to measure?');
  assert.equal($('a[href="#code"]').first().text().trim().replace(/\s*↓$/, ''), 'Read the code');
  assert.equal($('.bh-actions a[href="/codex/brotherhood-and-leadership/"]').text(), 'Read Chapter 6');
  const plate = $('.bh-plate');
  assert.equal(plate.find('img[src="/art/sunrise.svg"]').length, 1);
  assert.equal(plate.find('.quote-text').text(), 'If my brother lacks the knowledge to surpass me, I shall teach him. If he surpasses me, I shall yield the throne. Then I shall rise again.');
  assert.equal(plate.find('figcaption a').attr('href'), '/quotes/#s07');
  const perspectives = $('[data-perspective]');
  assert.deepEqual(perspectives.map((_, el) => $(el).find('h3').text()).get(), ['What did I teach him for?', 'What do I owe my teacher?', 'Whose work holds up?']);
  assert.deepEqual($('[data-perspective-link]').map((_, el) => el.attribs.href).get(), ['#teacher', '#pupil', '#brothers']);
  assert.equal(perspectives.filter('[hidden]').length, 0, 'every perspective is in the initial HTML and visible without scripts');
  assert.equal($('#code ol li').length, 5);
  assert.deepEqual($('#code ol li strong').map((_, el) => $(el).text()).get(), ['Truth above loyalty.', 'Teach without holding back.', 'Compete on equal terms.', 'Practice self-mastery.', 'Earn authority again.']);
  const details = $('.bh-details details');
  assert.equal(details.length, 3);
  assert.deepEqual(details.map((_, el) => el.attribs.open !== undefined).get(), [true, false, false]);
  assert.ok($('.bh-close a[href="/codex/brotherhood-and-leadership/"]').length);
  assert.doesNotMatch($('main').text(), /apply now|dues|log ?in|sign up|members? since/i);
  assert.equal($('.site-footer .signature').text(), 'Always Better');
});
