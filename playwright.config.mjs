import { defineConfig } from '@playwright/test';

const releaseCheck = process.env.SOLISM_RELEASE_CHECK === '1';
const target = releaseCheck ? undefined : process.env.SOLISM_TEST_URL;
const origin = target || 'http://127.0.0.1:4321';

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  workers: 3,
  retries: 0,
  use: { baseURL: origin, browserName: 'chromium' },
  webServer: target ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4321',
    url: origin,
    reuseExistingServer: !releaseCheck,
  },
});
