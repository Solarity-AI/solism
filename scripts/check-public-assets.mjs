import { execFileSync } from 'node:child_process';

// Astro copies public/ verbatim. Git's normal status omits ignored files.
const list = (...options) => execFileSync('git', ['ls-files', '-z', ...options, '--', 'public/'], { encoding: 'utf8' });

if (list('--others')) {
  throw new Error('Remove untracked or ignored files from public/ before publishing.');
}
if (list('--stage').split('\0').some(entry => entry && !/^100(644|755) /.test(entry))) {
  throw new Error('Only regular tracked files may be published from public/.');
}
