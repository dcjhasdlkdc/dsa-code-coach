import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';

// Isolated config: mock LLM + temp DB
process.env.LLM_PROVIDER = 'mock';
process.env.DB_PATH = path.join(os.tmpdir(), `coach-test-${Date.now()}.json`);

const { createApp } = await import('../src/app.js');

let server;
let base;

before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

test('health check', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).provider, 'mock');
});

test('rejects invalid analyze payloads', async () => {
  const res = await fetch(`${base}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'x' }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(body.details.some((d) => d.path === 'code'));
});

test('analyze -> history -> delete round trip (mock LLM)', async () => {
  const res = await fetch(`${base}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: 'Student',
      platform: 'codeforces',
      problem: { title: '4A. Watermelon' },
      language: 'GNU C++17',
      verdict: 'WRONG_ANSWER',
      code: 'int main(){ int a,b; cin>>a>>b; int p = a * b; cout<<p<<endl; }',
    }),
  });
  assert.equal(res.status, 201);
  const record = await res.json();
  assert.ok(record.id);
  assert.ok(record.result.issues.some((i) => i.source === 'static'));
  assert.ok(record.result.tags.includes('math'));

  const list = await (await fetch(`${base}/history?userId=student`)).json();
  assert.equal(list.length, 1);
  assert.equal(list[0].code, undefined, 'list omits code');

  const stats = await (await fetch(`${base}/history/stats?userId=student`)).json();
  assert.equal(stats.total, 1);
  assert.ok(stats.byType.edge_case >= 1);

  assert.equal((await fetch(`${base}/history/${record.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await fetch(`${base}/history/${record.id}`)).status, 404);
});

test('rejects bad handles', async () => {
  const res = await fetch(`${base}/profile/codeforces/${encodeURIComponent('bad handle!')}`);
  assert.equal(res.status, 400);
});

test('unknown route -> 404 json', async () => {
  const res = await fetch(`${base}/nope`);
  assert.equal(res.status, 404);
});
