import { appendFile, readdir } from 'node:fs/promises';

// Only published, content-addressed files can safely outlive a release.
export async function cacheBuildAssets({ dir }) {
  const assets = await readdir(new URL('_astro/', dir));
  const rules = assets.filter(name => /\.[\w-]{8}\.(css|js)$/.test(name)).sort().map(name =>
    `/_astro/${name}\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable, no-transform\n`
  );
  await appendFile(new URL('_headers', dir), '\n' + rules.join('\n'));
}
