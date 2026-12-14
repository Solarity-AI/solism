import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('../scripts/check-public-assets.mjs', import.meta.url));

test('release accepts only tracked regular public assets, including when git ignores a file', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'solism-assets-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, stdio: 'pipe' });
  const check = () => spawnSync(process.execPath, [checker], { cwd, encoding: 'utf8' });
  git('init', '--quiet');
  mkdirSync(join(cwd, 'public'));
  writeFileSync(join(cwd, '.gitignore'), '*.local\n');
  writeFileSync(join(cwd, 'public', 'robots.txt'), 'User-agent: *');
  git('add', '.');
  assert.equal(check().status, 0);

  const extra = join(cwd, 'public', 'draft.local');
  writeFileSync(extra, 'test fixture');
  assert.match(check().stderr, /untracked or ignored/);
  rmSync(extra);

  // The checker reads Git's index. This also exercises link mode on hosts without symlink privileges.
  const target = execFileSync('git', ['hash-object', '-w', '--stdin'], {
    cwd, input: '../.gitignore', encoding: 'utf8',
  }).trim();
  git('update-index', '--add', '--cacheinfo', '120000', target, 'public/linked.txt');
  assert.match(check().stderr, /regular tracked files/);
});

function headerRules() {
  return readFileSync(new URL('../dist/_headers', import.meta.url), 'utf8')
    .replaceAll('\r\n', '\n').trim().split(/\n(?=\/)/);
}

test('all visitor routes enforce the reading and privacy policies', () => {
  const globalRule = headerRules().find(rule => rule.startsWith('/*\n'));
  assert.ok(globalRule, 'missing site-wide header rule');
  assert.match(globalRule, /^  Strict-Transport-Security: max-age=31536000$/m);
  assert.match(globalRule, /^  Content-Security-Policy: default-src 'none'; .*frame-ancestors 'none'; .*connect-src 'none'$/m);
  assert.match(globalRule, /^  Referrer-Policy: no-referrer$/m);
  assert.match(globalRule, /^  X-Content-Type-Options: nosniff$/m);
  assert.match(globalRule, /^  Cross-Origin-Opener-Policy: same-origin$/m);
  assert.match(globalRule, /^  Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\)$/m);
});

test('only emitted fingerprinted bundles get a long-lived cache rule', () => {
  const dist = new URL('../dist/', import.meta.url);
  const rules = headerRules();
  const immutable = rules.filter(rule => rule.includes('immutable'));
  const targets = immutable.map(rule => rule.split('\n')[0]);
  const expected = readdirSync(new URL('_astro/', dist)).filter(name => /\.(css|js)$/.test(name));
  assert.ok(expected.length > 0);
  assert.deepEqual(targets.sort(), expected.map(name => '/_astro/' + name).sort());
  for (const rule of immutable) {
    assert.match(rule, /^\/_astro\/[^\n]+\.[\w-]{8}\.(css|js)\n/);
    assert.match(rule, /! Cache-Control\n\s+Cache-Control: public, max-age=31536000, immutable, no-transform/);
  }
  assert.match(rules[0], /Cache-Control: public, max-age=0, must-revalidate, no-transform/);
});
