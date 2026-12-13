import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The reference copy is the approved UTF-8 collection with private notes removed.
// Any change to a quotation, credit or source note must update both files together.
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = read('../src/data/quotations.json');
const reference = read('./fixtures/quotations-reference.json');
const bytes = value => value === undefined ? undefined : Buffer.from(value, 'utf8').toString('hex');
const fields = ['chapter', 'theme', 'text', 'author', 'work', 'url', 'context'];

test('every quotation matches the approved reference copy byte for byte', () => {
  assert.deepEqual(data.entries.map(entry => entry.id), reference.entries.map(entry => entry.id));
  for (const [index, expected] of reference.entries.entries()) {
    const actual = data.entries[index];
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), `${expected.id} fields`);
    for (const field of fields) {
      if (field === 'chapter') {
        assert.equal(actual.chapter, expected.chapter, `${expected.id}.chapter`);
        continue;
      }
      assert.equal(bytes(actual[field]), bytes(expected[field]),
        `${expected.id}.${field}: ${JSON.stringify(actual[field])} should be ${JSON.stringify(expected[field])}`);
    }
  }
});

test('the source note and featured placements match the approved reference copy', () => {
  assert.deepEqual(Object.keys(data.sourceNote).sort(), Object.keys(reference.sourceNote).sort());
  for (const [field, expected] of Object.entries(reference.sourceNote)) {
    assert.equal(bytes(data.sourceNote[field]), bytes(expected),
      `sourceNote.${field}: ${JSON.stringify(data.sourceNote[field])} should be ${JSON.stringify(expected)}`);
  }
  assert.deepEqual(data.featured, reference.featured);
});

test('quotation text uses composed Unicode and no replacement characters', () => {
  const raw = readFileSync(new URL('../src/data/quotations.json', import.meta.url), 'utf8');
  assert.equal(raw, raw.normalize('NFC'));
  assert.doesNotMatch(raw, /�|Ã|Â|â€/);
  assert.doesNotMatch(raw, /"editor"/);
});
