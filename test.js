const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'home-dashboard-test-'));
process.env.DASHBOARD_DB_PATH = path.join(testDataDir, 'dashboard.db');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

function request(port, route, { method = 'GET', body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: route,
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
    }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  const port = await getFreePort();
  process.env.PORT = String(port);
  const server = require('./server.js');

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    await new Promise((resolve) => setTimeout(resolve, 300));

    const health = await request(port, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');

    const metrics = await request(port, '/api/metrics');
    assert.equal(metrics.status, 200);
    for (const key of ['cpu', 'memory', 'disk']) {
      assert.ok(metrics.body[key] === null || (Number.isFinite(metrics.body[key]) && metrics.body[key] >= 0 && metrics.body[key] <= 100));
    }
    assert.equal(typeof metrics.body.uptime, 'string');

    const containers = await request(port, '/api/apps');
    assert.equal(containers.status, 200);
    assert.equal(containers.body.available, true);
    assert.ok(Array.isArray(containers.body.apps));

    const createApp = await request(port, '/api/apps', { method: 'POST', body: { name: 'Test App', url: 'http://localhost:3000', port: 3000, category: 'Test' } });
    assert.equal(createApp.status, 201);
    assert.equal(createApp.body.name, 'Test App');
    const appId = createApp.body.id;

    const action = await request(port, `/api/apps/${appId}/action`, { method: 'POST', body: { action: 'stop' } });
    assert.equal(action.status, 200);
    assert.equal(action.body.app.status, 'stopped');

    const deleteApp = await request(port, `/api/apps/${appId}`, { method: 'DELETE' });
    assert.equal(deleteApp.status, 200);

    const alerts = await request(port, '/api/alerts');
    assert.equal(alerts.status, 200);
    assert.ok(Array.isArray(alerts.body));
    assert.ok(alerts.body.every((alert) => !/CPU temperature nominal at 42|Storage partition \/data is at 78%/i.test(alert.message)));

    const history = await request(port, '/api/metrics/history');
    assert.equal(history.status, 200);
    assert.ok(Array.isArray(history.body));
    assert.ok(history.body.length <= 100);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve, reject) => server.closeDatabase((err) => (err ? reject(err) : resolve())));
    fs.rmSync(testDataDir, { recursive: true, force: true });
  }

  console.log('TEST PASSED');
}

runTests().then(
  () => process.exit(0),
  (err) => {
    console.error('TEST FAILED', err);
    process.exit(1);
  },
);
