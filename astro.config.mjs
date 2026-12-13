import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://solism.solarityai.com',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: { build: { sourcemap: false } },
});
