import { defineConfig } from '@playwright/test';

const localCheck = process.env.SOLISM_RELEASE_CHECK === '1' || process.env.npm_lifecycle_event === 'verify';
const target = localCheck ? undefined : process.env.SOLISM_TEST_URL;
const origin = target || 'http://127.0.0.1:4322';

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  workers: 3,
  retries: 0,
  use: { baseURL: origin, browserName: 'chromium' },
  webServer: target ? undefined : {
    // Keep Astro in the foreground so Playwright owns the preview for the full test.
    command: 'npm run preview -- --host 127.0.0.1 --port 4322 --ignore-lock',
    url: origin,
    reuseExistingServer: false,
  },
});
