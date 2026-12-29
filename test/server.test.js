import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
let child, base;
before(async () => {
  child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: '0', DB_HOST: '', DB_PORT: '', DB_USER: '', DB_PASSWORD: '', DB_NAME: '', DB_CA_CERT: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const [data] = await once(child.stdout, 'data');
  const port = String(data).match(/localhost:(\d+)/)?.[1];
  assert.ok(port && port !== '0');
  base = 'http://127.0.0.1:' + port;
});
after(() => child?.kill());
test('landing page displays and assets are served', async () => {
  const response = await fetch(base + '/');
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Your gym/);
  for (const path of ['/styles.css', '/main.js', '/fitx.svg']) {
    assert.equal((await fetch(base + path)).status, 200);
  }
});
test('unconfigured database returns safe failure', async () => {
  const response = await fetch(base + '/api/health');
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, message: 'Database connection unavailable.' });
});
test('health endpoint rejects mutations', async () => {
  assert.equal((await fetch(base + '/api/health', { method: 'POST' })).status, 405);
});
test('private configuration is not served', async () => {
  for (const path of ['/.env', '/.env.example', '/ca.pem', '/config/database.js', '/package.json']) assert.equal((await fetch(base + path)).status, 404);
});
