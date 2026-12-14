import assert from 'node:assert/strict';
import test from 'node:test';
import {
  attentionOrder, attentionSummary, binomial, deleteRecords, labKey,
  performanceByCondition, Predictions, protocols, readRecords, saveRecord, stimuli,
} from '../src/lib/lab.ts';

test('only an unused prediction can trigger a draw, even during reentry or after a failed draw', t => {
  const run = new Predictions();
  let calls = 0;
  t.mock.method(crypto, 'getRandomValues', bytes => {
    assert.equal(run.choose(run.count, 'Moon'), false);
    bytes[0] = calls++ % 2 === 0 ? 0 : 255;
    return bytes;
  });
  assert.equal(run.choose(1, 'Sun'), false);
  assert.equal(calls, 0);
  for (let n = 0; n < 40; n++) {
    assert.equal(run.result(), null);
    assert.equal(run.choose(n, 'Sun'), true);
    assert.equal(run.choose(n, 'Moon'), false);
    assert.equal(calls, n + 1);
  }
  assert.equal(run.choose(40, 'Moon'), false);
  assert.equal(run.result().hits, 20);
  assert.equal(run.result().trials.length, 40);
  assert.equal(calls, 40);
  const failed = new Predictions();
  crypto.getRandomValues.mock.mockImplementation(() => { throw new Error('unavailable'); });
  assert.throws(() => failed.choose(0, 'Sun'));
  assert.equal(failed.choose(0, 'Moon'), false);
  assert.equal(failed.result(), null);
});

test('exact one-sided binomial tail and two-sided Wilson bounds use all 40 trials', () => {
  assert.equal(binomial(0).probability, 1);
  assert.equal(binomial(40).probability, 1 / 2 ** 40);
  assert.equal(binomial(39).tail, 41);
  assert.equal(binomial(20).probability, 0.5 + 137846528820 / 2 ** 41);
  assert.ok(Math.abs(binomial(20).low - 0.351995) < 0.00001);
  assert.ok(Math.abs(binomial(20).high - 0.648005) < 0.00001);
  assert.ok(binomial(25).probability > 0.05);
  assert.ok(binomial(26).probability < 0.05);
  for (const invalid of [-1, 41, 4.5, NaN]) assert.throws(() => binomial(invalid));
});

test('attention reverses order and compares within each pair whichever condition starts', t => {
  let draw = 1;
  t.mock.method(crypto, 'getRandomValues', bytes => bytes.fill(draw--));
  assert.deepEqual(attentionOrder(), ['Breath', 'Sound', 'Sound', 'Breath']);
  assert.deepEqual(attentionOrder(), ['Sound', 'Breath', 'Breath', 'Sound']);
  const row = (condition, before, after) => ({ condition, before, after, interruptions: 0, milliseconds: 30000 });
  const ratings = [row('Sound', 3, 2), row('Breath', 1, 3), row('Breath', 3, 3), row('Sound', 1, 3)];
  assert.deepEqual(attentionSummary(ratings), { breath: [2, 0], sound: [-1, 2], pairs: [3, -2], mean: 0.5 });
  assert.throws(() => attentionSummary(ratings.slice(1)));
});

test('practice and scored blocks contain each pair equally, with an unbiased shuffle', t => {
  let draws = 0;
  t.mock.method(crypto, 'getRandomValues', bytes => bytes.fill(draws++ === 0 ? 255 : 0));
  for (const practice of [false, true]) {
    const deck = stimuli(practice);
    assert.equal(deck.length, practice ? 4 : 24);
    const pairs = Object.values(Object.groupBy(deck, card => card.word + card.ink));
    assert.deepEqual(pairs.map(group => group.length), Array(4).fill(practice ? 1 : 6));
  }
  assert.equal(draws, 23 + 3 + 1, 'reject the byte outside complete groups of 24');
});

test('errors and off-screen or implausible times still count for accuracy, with no invented median', () => {
  const blue = (milliseconds, answer = 'Blue', hidden = false) => ({ word: 'Blue', ink: 'Blue', milliseconds, answer, hidden });
  const rows = [blue(200), blue(150), blue(5000), blue(401), blue(5001), blue(149), blue(700, 'Yellow'),
    blue(800, 'Blue', true), { ...blue(123), word: 'Yellow' }];
  assert.deepEqual(performanceByCondition(rows, true), { correct: 7, total: 8, timed: 4, median: 300.5 });
  assert.deepEqual(performanceByCondition(rows, false), { correct: 1, total: 1, timed: 0, median: null });
});

function fixture() {
  const data = new Map([['solism.practice.checkmarks.v1', 'untouched']]);
  const device = {
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key),
  };
  const { version, outcome } = protocols.psychic;
  const record = { id: 'r', protocol: 'psychic', started: new Date().toISOString(), attempt: 1,
    version, outcome, complete: false, summary: 'Incomplete', notes: [] };
  return { data, device, record };
}

test('the versioned Lab key preserves ritual marks and records cannot silently reappear after deletion', () => {
  const { data, device, record } = fixture();
  assert.equal(labKey, 'solism.lab.results.v1');
  for (const field of ['version', 'outcome']) assert.throws(() => saveRecord({ ...record, [field]: '' }, false, device));
  saveRecord(record, false, device);
  assert.equal(readRecords(device)[0].complete, false);
  saveRecord({ ...record, complete: true }, true, device);
  assert.throws(() => saveRecord(record, true, device));
  saveRecord({ ...record, id: 'other' }, false, device);
  deleteRecords('other', device);
  assert.deepEqual(readRecords(device).map(row => row.id), ['r']);
  assert.throws(() => saveRecord({ ...record, id: 'other' }, true, device));
  deleteRecords(null, device);
  assert.deepEqual([...data], [['solism.practice.checkmarks.v1', 'untouched']]);
});

test('invalid saved data is never replaced when the browser cannot read it', () => {
  const { data, device, record } = fixture();
  data.set(labKey, '[{}]');
  assert.throws(() => saveRecord(record, false, device));
  assert.equal(data.get(labKey), '[{}]');
  assert.throws(() => readRecords({ getItem: () => { throw new Error('denied'); } }));
  assert.throws(() => deleteRecords(null, { removeItem: () => { throw new Error('denied'); } }));
});
