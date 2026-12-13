import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';

test('release checks start a fresh local preview even when a standalone test target is set', () => {
  const config = JSON.parse(execFileSync(process.execPath, [
    '--input-type=module', '-e',
    "import config from './playwright.config.mjs'; console.log(JSON.stringify(config));",
  ], { encoding: 'utf8', env: { ...process.env, SOLISM_RELEASE_CHECK: '1', SOLISM_TEST_URL: 'https://example.test' } }));
  assert.equal(config.use.baseURL, 'http://127.0.0.1:4321');
  assert.equal(config.webServer.url, config.use.baseURL);
  assert.equal(config.webServer.reuseExistingServer, false);
});
