/**
 * @module tests/integration/phase1-foundation
 * @description Automated Node.js integration tests verifying foundational Express 5 pipeline,
 * flat Protocol 78 error envelopes, purged routes, and body-parser guards (Protocol 68).
 */

import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../../src/app.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app).listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/v1/health returns UP status cleanly', async () => {
  const res = await fetch(`${baseUrl}/api/v1/health`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.status, 'UP');
  assert.equal(typeof body.timestamp, 'string');
  assert.equal(typeof body.uptime, 'number');
});

test('GET /api/v1/ping returns flat operational confirmation', async () => {
  const res = await fetch(`${baseUrl}/api/v1/ping`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.message, 'Operon API v1 operational');
});

test('Unmatched routes, legacy /api/health, and /uploads/* return flat 404 envelopes (Protocols 43, 78)', async () => {
  const endpoints = [
    `${baseUrl}/api/v1/nonexistent-endpoint`,
    `${baseUrl}/api/health`,
    `${baseUrl}/uploads/avatar.png`,
  ];

  for (const url of endpoints) {
    const res = await fetch(url);
    const body = await res.json();
    assert.equal(res.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.errorCode, 'NOT_FOUND');
    assert.equal(body.errors, null);
    assert.equal('data' in body, false);
    assert.equal('details' in body, false);
  }
});

test('Malformed JSON returns 400 MALFORMED_JSON and unsupported Content-Type returns 415 (Protocols 62, 77)', async () => {
  const malformedRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"email":"broken"',
  });
  const malformedBody = await malformedRes.json();
  assert.equal(malformedRes.status, 400);
  assert.equal(malformedBody.success, false);
  assert.equal(malformedBody.errorCode, 'MALFORMED_JSON');
  assert.equal(malformedBody.errors, null);

  const unsupportedRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: 'email=plain',
  });
  const unsupportedBody = await unsupportedRes.json();
  assert.equal(unsupportedRes.status, 415);
  assert.equal(unsupportedBody.errorCode, 'UNSUPPORTED_MEDIA_TYPE');
});

test('Oversized JSON payload (>10MB) returns 413 PAYLOAD_TOO_LARGE flat envelope (Protocol 77)', async () => {
  const oversizedPayload = JSON.stringify({ data: 'a'.repeat(10.5 * 1024 * 1024) });
  const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: oversizedPayload,
  });
  const body = await res.json();

  assert.equal(res.status, 413);
  assert.equal(body.success, false);
  assert.equal(body.errorCode, 'PAYLOAD_TOO_LARGE');
  assert.equal(body.errors, null);
  assert.equal('data' in body, false);
});
