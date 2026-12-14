import assert from 'node:assert/strict';
import test from 'node:test';
import { SessionTimer } from '../src/lib/practice.ts';
import { markKey, sessions } from '../src/lib/practice.ts';

test('phase boundaries follow elapsed time, even if no intermediate tick runs', () => {
  const clock = new SessionTimer();
  const start = 4000;
  clock.start(start);
  for (const [elapsed, seconds, phase] of [
    [0, 300, 'Settle'], [59999, 241, 'Settle'], [60000, 240, 'Observe'],
    [120000, 180, 'Reflect'], [239999, 61, 'Reflect'], [240000, 60, 'Commit'],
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
