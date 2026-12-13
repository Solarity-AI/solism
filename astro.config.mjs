import { defineConfig } from 'astro/config';
import { cacheBuildAssets } from './scripts/cache-build-assets.mjs';

export default defineConfig({
  site: 'https://solism.solarityai.com',
  output: 'static',
  integrations: [{ name: 'cache-build-assets', hooks: { 'astro:build:done': cacheBuildAssets } }],
  trailingSlash: 'always',
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  vite: { build: { sourcemap: false, assetsInlineLimit: 0 } },
});
