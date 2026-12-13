import assert from 'node:assert/strict';
import test from 'node:test';
import { SessionTimer } from '../src/lib/practice.ts';
import { candidates, rules } from '../src/lib/questions.ts';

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

test('all three editorial outcomes agree with the hypothetical scores', () => {
  const metrics = ['judgment', 'execution', 'integrity'];
  const strict = candidates.filter(candidate =>
    metrics.every(metric => candidates.every(other => candidate[metric] >= other[metric])));
  assert.equal(strict.length, 0);
  assert.equal(rules.find(r => r.id === 'strict').outcome, 'Nobody qualifies.');

  const means = candidates.map(candidate => ({
    name: candidate.name,
    score: metrics.reduce((sum, metric) => sum + candidate[metric], 0) / metrics.length,
  })).sort((a, b) => b.score - a.score);
  assert.equal(rules.find(r => r.id === 'equal').outcome,
    `Candidate ${means[0].name} wins with ${means[0].score.toFixed(1)}.`);

  const eligible = candidates.filter(candidate => metrics.every(metric => candidate[metric] >= 80));
  eligible.sort((a, b) => b.judgment - a.judgment);
  assert.equal(rules.find(r => r.id === 'judgment').outcome,
    `Candidate ${eligible[0].name} wins.`);
});
