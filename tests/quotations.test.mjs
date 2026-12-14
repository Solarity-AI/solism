import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { load } from 'cheerio';
import { quotes, featured, sourceNote, normalizeSearch, validateQuotations, selectedIds, sections, lineSegments } from '../src/lib/quotes.ts';
import { sessions } from '../src/lib/practice.ts';

const output = new URL('../dist/', import.meta.url);
const document = path => load(readFileSync(new URL(path.replace(/^\//, '') + 'index.html', output), 'utf8'));
const clean = text => text.replace(/\s+/g, ' ').trim();
const chapterSlugs = readdirSync(new URL('../src/content/codex/', import.meta.url))
  .filter(name => name.endsWith('.md')).map(name => name.slice(0, -3));
const chapterByNumber = new Map(chapterSlugs.map(slug => {
  const $ = document(`/codex/${slug}/`);
  return [Number($('article > header .eyebrow').text().match(/Chapter (\d+)/)[1]), { slug, title: $('h1').text().trim() }];
}));

test('the public data holds 50 distinct quotations and no private notes', () => {
  validateQuotations();
  validateQuotations([...chapterByNumber.keys()]);
  assert.throws(() => validateQuotations([1]), /every chapter needs exactly one epigraph/);
  assert.equal(quotes.length, 50);
  assert.equal(new Set(quotes.map(quote => quote.id)).size, 50);
  assert.equal(new Set(quotes.map(quote => normalizeSearch(quote.text))).size, 50);
  assert.deepEqual(['S', 'F', 'E'].map(prefix => quotes.filter(quote => quote.id[0] === prefix).length), [20, 20, 10]);
  const raw = readFileSync(new URL('../src/data/quotations.json', import.meta.url), 'utf8');
  assert.doesNotMatch(raw, /"editor"/);
  assert.doesNotMatch(raw, /\?\?/, 'no characters lost in transcription');
  for (const quote of quotes.filter(quote => quote.id[0] === 'S')) {
    assert.equal(quote.author, undefined, `${quote.id} stays anonymous`);
  }
});

test('search ignores case, diacritics and curly apostrophes', () => {
  assert.equal(normalizeSearch('Gheraṇḍa Saṃhitā'), 'gheranda samhita');
  assert.ok(normalizeSearch('Śiva Saṃhitā 5.248').includes('samhita'));
  assert.equal(normalizeSearch('ONE’S  values'), "one's values");
});

test('featured lines never leave a one- or two-letter word at the end of a line', () => {
  for (const quote of quotes) {
    const segments = lineSegments(quote.text);
    assert.equal(segments.map(segment => segment.text).join(''), quote.text, `${quote.id} keeps its exact text`);
    for (const { text, together } of segments) if (together) assert.match(text, /^(?:\p{L}{1,2} )+\S+$/u);
  }
  assert.deepEqual(lineSegments('I call it a sandcastle').filter(s => s.together).map(s => s.text), ['I call', 'it a sandcastle']);
  assert.equal(lineSegments('Idea and Aria').some(s => s.together), false, 'only whole short words are kept');
  const $ = document('/');
  assert.deepEqual($('.inscription .quote-keep').map((_, node) => $(node).text()).get(), ['I call', 'I call', 'I call']);
});

test('the collection renders every entry once, in order, with its text, credit and chapter', () => {
  const $ = document('/quotes/');
  assert.equal($('h1').text().trim(), 'Quotations');
  assert.equal($('title').text(), 'Quotations · Solism');
  const entries = $('figure[data-quote]');
  assert.equal(entries.length, 50);
  assert.deepEqual(entries.map((_, el) => el.attribs.id).get(), quotes.map(quote => quote.id.toLowerCase()));
  assert.deepEqual(['#aphorisms', '#voices', '#texts'].map(id => $(`${id} figure[data-quote]`).length), [20, 20, 10]);
  let outside = 0;
  for (const quote of quotes) {
    const entry = $(`#${quote.id.toLowerCase()}`);
    assert.equal(clean(entry.find('.quote-text').text()), clean(quote.text), quote.id);
    assert.equal(entry.find('.quote-theme').text(), quote.theme);
    assert.equal(entry.find('.quote-permalink').attr('href'), `/quotes/#${quote.id.toLowerCase()}`);
    const chapter = chapterByNumber.get(quote.chapter);
    const link = entry.find('.quote-chapter');
    assert.equal(link.attr('href'), `/codex/${chapter.slug}/`, quote.id);
    assert.equal(link.text(), `Read chapter ${String(quote.chapter).padStart(2, '0')} · ${chapter.title}\u00a0→`);
    if (quote.id[0] === 'S') {
      assert.equal(entry.find('.quote-credit').text(), `Solist aphorism ${quote.id.slice(1)}`);
      assert.equal(entry.find('cite').length, 0);
    } else {
      const source = entry.find('cite a');
      assert.equal(source.attr('href'), quote.url, quote.id);
      assert.equal(source.text(), quote.work);
      assert.equal(entry.find('.quote-credit').text(), quote.author);
      if (quote.context) assert.equal(entry.find('.quote-context').text(), quote.context);
      outside++;
    }
  }
  assert.equal(outside, 30);
  assert.equal($('[data-quote] .quote-context').length, quotes.filter(quote => quote.context).length);
  assert.ok($('#e04 .quote-context').length && $('#e10 .quote-context').length);
});

test('the interpretive source note sits beside E01, outside the 50 entries', () => {
  const $ = document('/quotes/');
  const note = $('[data-source-note]');
  assert.equal(note.length, 1);
  assert.equal(note.prev().attr('id'), sourceNote.adjacentTo.toLowerCase());
  assert.equal(note.find('[data-quote]').length, 0);
  assert.equal(note.find('.source-note-label').text(), sourceNote.label);
  assert.equal(note.find('.source-note-text').text(), sourceNote.text);
  assert.equal(note.find('a').attr('href'), sourceNote.url);
  assert.doesNotMatch(note.find('.source-note-label').text(), /Pancham Sinh/);
});

test('15 distinct featured quotations appear in place and link to their collection entries', () => {
  const placements = [];
  const expectFeature = (path, scope, id) => {
    const $ = document(path);
    const figure = $(scope).find('figure.quotation--feature');
    assert.equal(figure.length, 1, `${path} ${scope}`);
    const quote = quotes.find(entry => entry.id === id);
    assert.equal(clean(figure.find('.quote-text').text()), clean(quote.text), `${path} ${id}`);
    assert.equal(figure.find('figcaption a').attr('href'), `/quotes/#${id.toLowerCase()}`);
    if (id[0] !== 'S') assert.equal(figure.find('cite').text(), quote.work);
    assert.equal(figure.attr('id'), undefined, 'features never take the collection ID');
    placements.push(id);
    return { $, figure };
  };
  const home = expectFeature('/', '.inscription', featured.home);
  assert.equal(home.$('.inscription a.inscription-more').attr('href'), '/quotes/');
  assert.equal(home.$('.inscription a.inscription-more').text(), 'Explore all 50 quotes\u00a0→');
  assert.ok(home.$('.journey').next().is('.inscription'), 'the inscription follows the journey');

  const readAll = document('/codex/read-all/');
  for (const [number, { slug }] of chapterByNumber) {
    const id = featured.chapters[String(number)];
    const { $ } = expectFeature(`/codex/${slug}/`, `article#${slug}`, id);
    for (const view of [$(`article#${slug}`), readAll(`article#${slug}`)]) {
      const epigraph = view.find('figure.quotation--epigraph');
      assert.equal(epigraph.length, 1, slug);
      assert.ok(epigraph.next().is('.chapter-copy'), `${slug}: the epigraph precedes the chapter text`);
      assert.equal(clean(epigraph.find('.quote-text').text()), clean(quotes.find(entry => entry.id === id).text));
    }
  }

  const practice = document('/rituals/');
  const items = practice('.reflections li');
  assert.equal(items.length, sessions.length);
  for (const session of sessions) {
    const reading = practice(`details[data-reading="${session.id}"]`);
    assert.equal(reading.length, 1);
    assert.equal(reading.find('summary').text(), `Reading for ${session.name}`);
    assert.ok(reading.prev().is(`[data-select-session="${session.id}"]`), 'the reading follows the action');
    assert.equal(reading.attr('open'), undefined);
    expectFeature('/rituals/', `details[data-reading="${session.id}"]`, featured.practice[session.id]);
  }

  const about = expectFeature('/about/', '#meaning', featured.about);
  assert.equal(about.$('#references a[href="/quotes/"]').text(), 'Quotations and sources');

  assert.equal(placements.length, 15);
  assert.equal(new Set(placements).size, 15);
  assert.equal(featured.questions, undefined, 'the retired Questions page has no placement');
});

test('contents, footer and the Quotes menu link to the collection', () => {
  const contents = document('/codex/');
  assert.equal(contents('.chapter-list li').length, 8);
  assert.equal(contents('.chapter-list a[href="/quotes/"]').length, 0);
  assert.equal(contents('.edition-index > .contents-more a[href="/quotes/"]').text(), 'Quotations');
  for (const path of ['/', '/quotes/', '/codex/']) {
    const $ = document(path);
    assert.equal($('.masthead .nav-panel--teachings .nav-group:last-child a[href="/quotes/"]').text(), 'All Quotes', path);
    assert.equal($('.site-footer a[href="/quotes/"]').text(), 'Quotes');
    assert.equal($('.site-footer .signature').text(), 'Always Better');
  }
});

test('Selected Quotes shows 10 existing records in the approved order, each linked to its entry', () => {
  assert.deepEqual([...selectedIds], ['S01', 'S03', 'S04', 'S07', 'S08', 'S14', 'S16', 'S20', 'F01', 'F10']);
  const $ = document('/quotes/selected/');
  assert.equal($('h1').text().trim(), 'Selected Quotes');
  const items = $('.selected-list > li');
  assert.deepEqual(items.map((_, el) => el.attribs['data-selected']).get(), [...selectedIds]);
  for (const item of items.toArray()) {
    const id = item.attribs['data-selected'];
    const quote = quotes.find(entry => entry.id === id);
    assert.equal(clean($(item).find('.quote-text').text()), clean(quote.text), id);
    assert.equal($(item).find('figcaption a').attr('href'), `/quotes/#${id.toLowerCase()}`);
    assert.equal($(item).find('a.selected-entry').attr('href'), `/quotes/#${id.toLowerCase()}`);
    assert.equal($(item).find('[id]').length, 0, `${id}: the selection never repeats a collection ID`);
  }
  assert.equal(quotes.length, 50, 'no duplicate records');
});

test('collection sections match the Quotes menu labels', () => {
  assert.deepEqual(sections.map(section => section.title), ['Solist Aphorisms', 'Great Minds', 'Esoteric Scriptures']);
  const $ = document('/quotes/');
  assert.deepEqual(['aphorisms', 'voices', 'texts'].map(id => $(`#${id}-title`).text()), ['Solist Aphorisms', 'Great Minds', 'Esoteric Scriptures']);
  const menu = $('.masthead .nav-panel--teachings .nav-group:last-child a').map((_, el) => [[$(el).text(), el.attribs.href]]).get();
  assert.deepEqual(menu, [
    ['Selected Quotes', '/quotes/selected/'], ['Solist Aphorisms', '/quotes/#aphorisms'], ['Great Minds', '/quotes/#voices'],
    ['Esoteric Scriptures', '/quotes/#texts'], ['All Quotes', '/quotes/'],
  ]);
});
