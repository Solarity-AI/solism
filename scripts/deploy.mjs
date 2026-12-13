import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const remote = 'https://github.com/Solarity-AI/solism.git';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const run = (command, args, env = process.env) => execFileSync(command, args, { cwd: root, stdio: 'inherit', env });

const revision = git('rev-parse', 'HEAD');
const main = git('ls-remote', '--exit-code', remote, 'refs/heads/main').split(/\s+/)[0];
if (revision !== main || git('status', '--porcelain')) {
  throw new Error('Deploy from a clean checkout of the published main commit.');
}

run(process.execPath, ['scripts/check-public-assets.mjs']);
run('npm', ['run', 'check']);
run('npm', ['run', 'build']);
run('npm', ['test']);
run('npm', ['run', 'test:browser'], { ...process.env, SOLISM_RELEASE_CHECK: '1' });
run('npm', ['exec', '--', 'wrangler', 'deploy', '--tag', revision.slice(0, 12),
  '--message', `Solism edition ${revision}`]);
