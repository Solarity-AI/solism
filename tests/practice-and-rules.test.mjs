import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { invitation } from '../src/lib/brotherhood.ts';
import { SessionTimer, localDay, markKey, readMarks, saveMarks, sessions, phases, suggestedSession, readTimer, saveTimer } from '../src/lib/practice.ts';

test('phase boundaries follow elapsed time, even if no intermediate tick runs', () => {
  const clock = new SessionTimer();
  const start = 4000;
  clock.start(start);
  for (const [elapsed, seconds, phase] of [
    [0, 300, 'Data'], [59999, 241, 'Data'], [60000, 240, 'Compute'],
    [179999, 121, 'Compute'], [180000, 120, 'Algorithm'], [239999, 61, 'Algorithm'],
    [240000, 60, 'Act'], [299999, 1, 'Act'], [300000, 0, 'Act'],
  ]) {
    const sample = clock.sample(start + elapsed);
    assert.equal(sample.secondsLeft, seconds);
    assert.equal(sample.phase.name, phase);
  }
  assert.equal(clock.sample(start + 600000).secondsLeft, 0);
  assert.equal(clock.status, 'complete');
});

test('paused time does not consume the session and reset restores five minutes', () => {
  const clock = new SessionTimer();
  clock.start(0);
  clock.pause(10000);
  assert.equal(clock.sample(1000000).secondsLeft, 290);
  clock.start(1000000);
  assert.equal(clock.sample(1001000).secondsLeft, 289);
  clock.reset();
  assert.equal(clock.status, 'ready');
  assert.equal(clock.sample(2000000).secondsLeft, 300);
});

test('the five rituals keep their identifiers and the existing storage key', () => {
  assert.deepEqual(sessions.map(session => session.id), ['plan', 'see-clearly', 'master-yourself', 'act', 'review']);
  assert.equal(markKey, 'solism.practice.checkmarks.v1');
});

const today = '2026-01-01';

function memoryStore() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

test('cleanup preserves a fresh record saved by another tab between reads', () => {
  const store = memoryStore();
  const fresh = JSON.stringify({ day: today, ids: ['review'] });
  store.setItem(markKey, JSON.stringify({ day: '2025-12-31', ids: ['plan'] }));
  const read = store.getItem;
  store.getItem = key => {
    const previous = read(key);
    store.getItem = read;
    store.setItem(markKey, fresh);
    return previous;
  };
  assert.deepEqual(readMarks(store, today), new Set(['review']));
  assert.deepEqual(readMarks(store, today), new Set(['review']));
});

test('repeated replacements defer the edit without deleting another tab’s changes', () => {
  let reads = 0;
  let removed = false;
  const changing = {
    getItem: () => String(++reads),
    removeItem: () => { removed = true; },
  };
  assert.equal(readMarks(changing, today), null);
  assert.equal(reads, 3);
  assert.equal(removed, false);
});

test('a denied deletion reports failure and leaves saved progress intact', () => {
  const store = memoryStore();
  saveMarks(store, today, new Set(['act']));
  store.removeItem = () => { throw new Error('Denied'); };
  assert.equal(saveMarks(store, today, new Set()), false);
  assert.deepEqual(readMarks(store, today), new Set(['act']));
});

test('unavailable storage is distinct from an empty day', () => {
  const blocked = () => { throw new Error('Denied'); };
  assert.deepEqual(readMarks(memoryStore(), today), new Set());
  for (const store of [null, { getItem: blocked, setItem: blocked }]) {
    assert.equal(readMarks(store, today), null);
    assert.equal(saveMarks(store, today, new Set(['plan'])), false);
  }
});

test('saving and clearing checkmarks leaves unrelated records untouched', () => {
  const store = memoryStore();
  store.setItem('unrelated', 'keep');
  const marks = new Set(['plan', 'review']);
  assert.equal(saveMarks(store, today, marks), true);
  assert.deepEqual(JSON.parse(store.getItem(markKey)), { day: today, ids: [...marks] });
  assert.deepEqual(readMarks(store, today), marks);
  assert.equal(saveMarks(store, today, new Set()), true);
  assert.equal(store.getItem(markKey), null);
  assert.equal(store.getItem('unrelated'), 'keep');
});

test('only distinct known sessions survive a mixed checkmark list', () => {
  const store = memoryStore();
  const ids = ['plan', 'retired', 'plan', null, 1, ['act'], 'review'];
  store.setItem(markKey, JSON.stringify({ day: today, ids }));
  assert.deepEqual(readMarks(store, today), new Set(['plan', 'review']));
});

test('damaged, malformed and expired records are removed on read', () => {
  const store = memoryStore();
  for (const raw of ['{', 'null', JSON.stringify({ day: today, ids: 'plan' }),
    JSON.stringify({ day: '2025-12-31', ids: ['act'] })]) {
    store.setItem(markKey, raw);
    assert.deepEqual(readMarks(store, today), new Set());
    assert.equal(store.getItem(markKey), null);
  }
});

test('the local calendar rolls over at midnight and pads January dates', () => {
  assert.equal(localDay(new Date(2025, 11, 31, 23, 59, 59, 999)), '2025-12-31');
  assert.equal(localDay(new Date(2026, 0, 1, 0, 0)), today);
});

test('pausing at the deadline completes the ritual until reset', () => {
  const clock = new SessionTimer();
  clock.start(100);
  clock.pause(300100);
  assert.equal(clock.status, 'complete');
  clock.start(400000);
  assert.equal(clock.status, 'complete');
  assert.equal(clock.sample(400001).secondsLeft, 0);
  clock.reset();
  clock.start(500000);
  assert.equal(clock.sample(501000).secondsLeft, 299);
});

test('duplicate start and pause do not lose elapsed time', () => {
  const clock = new SessionTimer();
  clock.start(1000);
  clock.start(2000);
  clock.pause(3000);
  clock.pause(10000);
  assert.equal(clock.sample(11000).elapsed, 2000);
  clock.start(12000);
  assert.equal(clock.sample(13000).elapsed, 3000);
});

test('early samples and partial seconds never shorten the displayed countdown', () => {
  const clock = new SessionTimer();
  clock.start(5000);
  assert.equal(clock.sample(4999).elapsed, 0);
  assert.equal(clock.sample(5999).secondsLeft, 300);
  assert.equal(clock.sample(6000).secondsLeft, 299);
  assert.equal(clock.sample(304999).secondsLeft, 1);
});

const manifest = JSON.parse(readFileSync(new URL('../docs/solism/taxonomy.json', import.meta.url)));
test('all five reflections, time focuses, outputs and phase instructions agree with the edition', () => {
  assert.deepEqual(sessions.map(({reflection, ...rest}) => ({...rest, prompt: reflection})), manifest.dailyRituals.sessions);
  for (const [i, phase] of phases.entries()) {
    const specified = manifest.dailyRituals.phases[i];
    assert.equal(phase.name, specified.name);
    assert.equal(phase.prompt, specified.prompt);
    assert.equal((phases[i + 1]?.start ?? 300000) - phase.start, specified.seconds * 1000);
  }
});

test('suggestions follow five local windows through midnight', () => {
  const expected = [[0,'review'],[4,'review'],[5,'plan'],[8,'plan'],[9,'see-clearly'],[11,'see-clearly'],
    [12,'master-yourself'],[15,'master-yourself'],[16,'act'],[20,'act'],[21,'review'],[23,'review']];
  for (const [hour, id] of expected) assert.equal(suggestedSession(new Date(2026,3,14,hour)).id,id);
});

test('elapsed time recovers through a reload or sleep and malformed saved sessions are ignored', () => {
  const store = memoryStore();
  const record = { id:'master-yourself', status:'running', elapsed:48000, savedAt:1000000 };
  saveTimer(store, record);
  assert.deepEqual(readTimer(store), record);
  for (const [status, away, expected] of [['running',132000,180000],['running',400000,300000],['paused',400000,48000],['running',-1000,48000]]) {
    const timer = new SessionTimer();
    timer.restore({...record, status}, 1000, record.savedAt + away);
    assert.equal(timer.sample(1000).elapsed,expected);
    if (expected === 300000) assert.equal(timer.status,'complete');
  }
  for (const invalid of [{id:'invalid'},{status:'started'},{elapsed:-1},{elapsed:Infinity},{savedAt:null}]) {
    saveTimer(store,{...record,...invalid});
    assert.equal(readTimer(store),null);
  }
  assert.equal(readTimer(null), null);
});

test('only the confirmed Brotherhood invitation can be rendered', () => {
  const configured = manifest.brotherhood;
  assert.deepEqual(invitation(configured), {name:'Solarity Brotherhood',href:'https://t.me/solarity_brotherhood',action:'Join on Telegram'});
  for (const value of [null,{}, {...configured,approvedUrl:'https://t.me.example/solarity_brotherhood'},
    {...configured,approvedUrl:'javascript:alert(1)'},{...configured,approvedDisplayName:''}]) {
    assert.equal(invitation(value),null);
  }
});
