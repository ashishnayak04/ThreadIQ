// Local HTTP/database smoke check. No person media, model generation or external API calls.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';

const origin = 'http://localhost:4000';
const checks = [];
let token;
let accountCreated = false;
const password = `LocalCheck${randomUUID()}!`;
const email = `readiness-${randomUUID()}@threadiq.local`;

async function request(path, method = 'GET', body, expected = 200, authenticated = true) {
  const response = await fetch(`${origin}/api/v1${path}`, {
    method,
    headers: {
      Origin: 'http://localhost:3000',
      'Content-Type': 'application/json',
      ...(authenticated && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, expected, `${method} ${path}`);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:3000');
  checks.push({ check: `${method} ${path}`, status: response.status });
  return response;
}

try {
  for (const url of ['http://localhost:8100/health', `${origin}/health`, 'http://localhost:3000/login', 'http://localhost:3000/register', 'http://localhost:3000/try-on', 'http://localhost:3000/looks']) {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200, url);
    checks.push({ check: url, status: response.status });
  }
  await request('/try-on/jobs', 'GET', undefined, 401, false);
  const registration = await request('/auth/register', 'POST', { email, password, firstName: 'Readiness', lastName: 'Check' }, 201, false);
  const registered = (await registration.json()).data;
  token = registered.accessToken;
  accountCreated = true;
  assert.ok(token);
  assert.match(registration.headers.get('set-cookie') ?? '', /HttpOnly/i);
  const login = await request('/auth/login', 'POST', { email, password }, 200, false);
  token = (await login.json()).data.accessToken;
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const refresh = await fetch(`${origin}/api/v1/auth/refresh`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(15000) });
  assert.equal(refresh.status, 200);
  token = (await refresh.json()).data.accessToken;
  checks.push({ check: 'refresh-cookie rotation', status: 200 });
  for (const path of ['/auth/me', '/dashboard/summary', '/try-on/quota', '/try-on/jobs', '/saved-looks', '/studio/closet', '/studio/specs']) {
    await request(path);
  }
  const profile = { specs: { body_build: 'regular', estimated_size: 'M', shoulder_ratio: 1.12, shoulder_width_label: 'balanced', height_profile: 'average', skin_tone: 'medium', hair_color: 'dark-brown', hair_style: 'short', confidence: 0, framing: 'upper-body', notes: [] }, occasion: 'Local readiness check' };
  await request('/studio/specs', 'PUT', profile);
  const specs = (await (await request('/studio/specs')).json()).data;
  assert.ok(JSON.stringify(specs).includes('Local readiness check'));
  await request('/try-on/jobs/not-a-real-job', 'GET', undefined, 404);
} finally {
  if (accountCreated && token) {
    await request('/users/me', 'DELETE', undefined, 204);
  }
  await mkdir(new URL('../.tmp-browser/local-stack/', import.meta.url), { recursive: true });
  await writeFile(new URL('../.tmp-browser/local-stack/smoke.json', import.meta.url), JSON.stringify({ scope: 'Local HTTP/auth/database only; no model generation or browser interaction', checks }, null, 2));
}
console.log(`${checks.length} local readiness checks passed; temporary account deleted.`);
