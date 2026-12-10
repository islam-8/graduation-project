import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// The Worker is an ES module with a .js extension; load a .mjs copy so Node
// treats it as such without adding a package.json to a static site.
const source = await readFile(new URL('../worker/telegram-proxy-worker.js', import.meta.url), 'utf8');
const dir = await mkdtemp(join(tmpdir(), 'worker-'));
await writeFile(join(dir, 'worker.mjs'), source);
const { default: worker, validate } = await import(pathToFileURL(join(dir, 'worker.mjs')));

const ORIGIN = 'https://islam-8.github.io';
const ENV = { BOT_TOKEN: 'test-token', CHAT_ID: '42', ALLOWED_ORIGIN: ORIGIN };
const FORM = { name: 'A', org: '', email: 'a@example.org', subject: 'General Enquiry', message: 'Hello' };

const request = (body, { origin = ORIGIN, method = 'POST' } = {}) =>
  new Request('https://proxy.example/', {
    method,
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });

test('valid submission is forwarded as plain text', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return new Response('{}', { status: 200 });
  });
  const res = await worker.fetch(request(FORM), ENV);
  assert.equal(res.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.chat_id, '42');
  assert.equal(calls[0].body.parse_mode, undefined);
  assert.match(calls[0].body.text, /a@example\.org/);
});

test('foreign origins are rejected before anything is sent', async (t) => {
  const spy = t.mock.method(globalThis, 'fetch', async () => new Response('{}'));
  const res = await worker.fetch(request(FORM, { origin: 'https://evil.example' }), ENV);
  assert.equal(res.status, 403);
  assert.equal(spy.mock.callCount(), 0);
});

test('preflight and wrong methods', async () => {
  assert.equal((await worker.fetch(request(null, { method: 'OPTIONS' }), ENV)).status, 204);
  assert.equal((await worker.fetch(request(null, { method: 'GET' }), ENV)).status, 405);
});

test('missing secrets fail closed', async () => {
  const res = await worker.fetch(request(FORM), { ALLOWED_ORIGIN: ORIGIN });
  assert.equal(res.status, 500);
});

test('validation', () => {
  assert.ok(validate(FORM).data);
  assert.equal(validate({ ...FORM, email: 'nope' }).error, 'invalid email');
  assert.equal(validate({ ...FORM, message: ' ' }).error, 'missing message');
  assert.equal(validate({ ...FORM, message: 'x'.repeat(2001) }).error, 'message too long');
  assert.equal(validate({ ...FORM, name: 5 }).error, 'invalid name');
  assert.equal(validate(null).error, 'invalid body');
});

test('upstream failure is reported', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 401 }));
  assert.equal((await worker.fetch(request(FORM), ENV)).status, 502);
});
