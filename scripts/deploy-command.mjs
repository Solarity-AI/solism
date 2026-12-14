import { existsSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

// npm run supplies the CLI file. Node can execute it directly even when npm is a Windows .cmd shim.
export function npmCommand(args, env = process.env, platform = process.platform) {
  if (env.npm_execpath) return [process.execPath, [env.npm_execpath, ...args]];
  if (platform !== 'win32') return ['npm', args];

  // A direct invocation of the release script has no npm lifecycle environment.
  for (const dir of (env.PATH ?? '').split(';')) {
    if (!isAbsolute(dir)) continue;
    const cli = join(dir, 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (existsSync(cli)) return [process.execPath, [cli, ...args]];
  }
  throw new Error('Start the release with npm run deploy so npm supplies its CLI path.');
}
