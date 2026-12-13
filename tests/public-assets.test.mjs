import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

  const link = join(cwd, 'public', 'linked.txt');
  symlinkSync('../.gitignore', link);
  git('add', 'public/linked.txt');
  assert.match(check().stderr, /regular tracked files/);
});

test('all visitor routes require secure transport on this hostname', () => {
  const headers = readFileSync(new URL('../dist/_headers', import.meta.url), 'utf8');
  const globalRule = headers.split(/(?=^\S)/m).find(rule => rule.startsWith('/*\n'));
  assert.match(globalRule, /^\s*Strict-Transport-Security: max-age=31536000\s*$/m);
});
