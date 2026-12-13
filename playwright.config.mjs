import { defineConfig } from '@playwright/test';

const origin = process.env.SOLISM_TEST_URL || 'http://127.0.0.1:4321';

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  workers: 3,
  retries: 0,
  use: { baseURL: origin, browserName: 'chromium' },
  webServer: process.env.SOLISM_TEST_URL ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4321',
    url: origin,
    reuseExistingServer: true,
  },
});
