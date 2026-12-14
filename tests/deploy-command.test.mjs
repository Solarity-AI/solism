import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { npmCommand } from '../scripts/deploy-command.mjs';

for (const [system, cli] of [
  ['win32', 'C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js'],
  ['linux', '/usr/lib/node_modules/npm/bin/npm-cli.js'],
]) {
  test(`release uses Node and the npm CLI on ${system}`, () => {
    for (const args of [['run', 'verify'], ['exec', '--', 'wrangler', 'deploy', '--message', 'Solism edition abc']]) {
      assert.deepEqual(npmCommand(args, { npm_execpath: cli }, system), [process.execPath, [cli, ...args]]);
    }
  });
}

test('the CLI receives each argument intact without shell parsing', t => {
  const dir = mkdtempSync(join(tmpdir(), 'release command '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, 'node_modules', 'npm', 'bin');
  mkdirSync(bin, { recursive: true });
  const cli = join(bin, 'npm-cli.js');
  writeFileSync(cli, 'console.log(JSON.stringify(process.argv.slice(2)))');
  const args = ['exec', '--', 'wrangler', 'deploy', '--message', 'Solism edition abc & def'];
  const result = execFileSync(...npmCommand(args, { PATH: dir }, 'win32'), { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(result), args);
});

test('a missing npm entry point gives the supported release command', () => {
  assert.deepEqual(npmCommand(['--version'], {}, 'linux'), ['npm', ['--version']]);
  assert.throws(() => npmCommand([], {}, 'win32'), /npm run deploy/);
});
