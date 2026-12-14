import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';

const target = 'https://example.test';
function browserConfig(command, release = '', targetURL = target) {
  return JSON.parse(execFileSync(process.execPath, [
    '--input-type=module', '-e',
    "import config from './playwright.config.mjs'; console.log(JSON.stringify(config));",
  ], {
    encoding: 'utf8',
    env: { ...process.env, npm_lifecycle_event: command, SOLISM_RELEASE_CHECK: release, SOLISM_TEST_URL: targetURL },
  }));
}

test('local verification and release checks use a fresh preview on the test port', () => {
  for (const config of [browserConfig('verify'), browserConfig('test:browser', '1')]) {
    assert.equal(config.use.baseURL, 'http://127.0.0.1:4322');
    assert.equal(config.webServer.url, config.use.baseURL);
    assert.match(config.webServer.command, /--ignore-lock$/);
    assert.doesNotMatch(config.webServer.command, /--background/);
    assert.equal(config.webServer.reuseExistingServer, false);
  }
});

test('standalone browser checks can still target an existing deployment', () => {
  const config = browserConfig('test:browser');
  assert.equal(config.use.baseURL, target);
  assert.equal(config.webServer, undefined);
});

test('a focused local browser test refuses an occupied preview port', () => {
  const config = browserConfig('test:browser', '', '');
  assert.equal(config.webServer.reuseExistingServer, false);
  assert.equal(config.webServer.url, config.use.baseURL);
});
