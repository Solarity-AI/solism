import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { comparisons, validateComparisons, entriesPerPage } from '../src/lib/comparisons.ts';
import { comparisonPages } from '../src/lib/navigation.ts';

const output = new URL('../dist/', import.meta.url);
const document = path => load(readFileSync(new URL(path.replace(/^\//, '') + 'index.html', output), 'utf8'));
const entry = (rank, name) => ({
  rank, name, idea: 'An idea.', agreement: 'Agreement.', disagreement: 'Disagreement.', chapter: 1,
  source: { title: 'A work', locator: 'Book 1', url: 'https://example.org/work' },
});
const sample = () => Object.fromEntries(comparisonPages.map(page => [page.slug, {
  title: page.title, intro: 'Intro.', entries: Array.from({ length: entriesPerPage }, (_, i) => entry(i + 1, `${page.slug} ${i + 1}`)),
}]));

test('the validator accepts complete data and rejects gaps, fake ranks, missing sources and repeats', () => {
  validateComparisons(sample());
  const short = sample(); short['closest-religions'].entries.pop();
  assert.throws(() => validateComparisons(short), /9 entries/);
  const unsourced = sample(); unsourced['opposing-religions'].entries[2].source.url = 'http://example.org';
  assert.throws(() => validateComparisons(unsourced), /incomplete source/);
  const repeated = sample(); repeated['opposing-philosophies'].entries[0].name = 'closest-philosophies 1';
  assert.throws(() => validateComparisons(repeated), /also appears/);
  const ranked = sample(); ranked['closest-philosophies'].entries[0].rank = 2;
  assert.throws(() => validateComparisons(ranked), /rank 2/);
  const chapter = sample(); chapter['closest-historical-figures'].entries[0].chapter = 9;
  assert.throws(() => validateComparisons(chapter), /invalid chapter/);
  const last = sample(); last['closest-religions'].entries[0].chapter = 8;
  validateComparisons(last);
  assert.throws(() => validateComparisons(last, [1]), /invalid chapter 8/);
  const missing = sample(); delete missing['opposing-historical-figures'];
  assert.throws(() => validateComparisons(missing), /expected/);
});

test('the published data has 6 pages of 10 checked entries, 60 distinct names', () => {
  validateComparisons(comparisons);
  const names = Object.values(comparisons).flatMap(page => page.entries.map(item => item.name));
  assert.equal(names.length, 60);
  assert.equal(new Set(names).size, 60);
});

test('each comparison page renders 10 full entries with a chapter link and a checked source', () => {
  for (const page of comparisonPages) {
    const $ = document(page.url);
    assert.equal($('h1').text(), page.title);
    assert.match($('.comparison-method').text(), /editorial judgment/);
    const items = $('[data-comparison-entry]');
    assert.equal(items.length, 10, page.slug);
    comparisons[page.slug].entries.forEach((data, index) => {
      const item = items.eq(index);
      assert.equal(item.find('h2').text(), data.name);
      assert.equal(item.find('.comparison-idea').text(), data.idea);
      assert.equal(item.find('[data-agreement]').text(), data.agreement);
      assert.equal(item.find('[data-disagreement]').text(), data.disagreement);
      const destination = item.find('.comparison-chapter').attr('href');
      assert.match(destination, /^\/codex\/[a-z-]+\/$/);
      const chapter = document(destination);
      assert.equal(Number(chapter('article > header .eyebrow').text().match(/Chapter (\d+)/)[1]), data.chapter);
      assert.match(item.find('.comparison-chapter').text(), new RegExp(`^Read chapter 0${data.chapter} · `));
      assert.equal(item.find('.comparison-source a').attr('href'), data.source.url);
      assert.ok(item.find('.comparison-source').text().includes(data.source.locator));
    });
    assert.equal($('.comparison-more a').length, 5);
  }
});
