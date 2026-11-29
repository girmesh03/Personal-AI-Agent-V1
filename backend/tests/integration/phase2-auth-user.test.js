/**
 * @module tests/integration/phase2-auth-user
 * @description Automated end-to-end integration test suite exercising real Express 5 routes,
 * Zod 4 validators, controllers, services, AES-256-GCM encryption, JWT cookie rotation, Option A
 * signed Cloudinary flow, Google SSO email verification, Google Drive OAuth & upload, Telegram
 * connectors, and Three-Tier account deletion against live MongoDB Atlas with guaranteed
 * `*@operon-test.local` cleanup (Protocol 68).
 */

import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import app from '../../src/app.js';
import { connectDB, disconnectDB } from '../../src/config/db.js';
import { env } from '../../src/config/env.js';
import { User } from '../../src/models/User.js';
import { GOOGLE_OAUTH_CONSTANTS } from '../../src/utils/constants.js';
import { signOAuthStateToken } from '../../src/utils/token.js';
import { decryptSecret } from '../../src/utils/crypto.js';

const TEST_DOMAIN_REGEX = /@operon-test\.local$/i;
const originalFetch = globalThis.fetch;

/**
 * Lightweight stateful HTTP cookie jar tracking response `set-cookie` headers across requests.
 */
class CookieJar {
  constructor() {
    this.cookies = new Map();
    this.lastSetCookies = [];
  }

  capture(res) {
    const rawHeaders =
      typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    this.lastSetCookies = rawHeaders;
    for (const line of rawHeaders) {
      const [pair] = line.split(';');
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const val = pair.slice(eqIdx + 1).trim();
      if (!val || /Expires=Thu, 01 Jan 1970/i.test(line) || /Max-Age=0/i.test(line)) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, val);
      }
    }
  }

  toHeader() {
    if (this.cookies.size === 0) return '';
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  async request(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    const cookieHeader = this.toHeader();
    if (cookieHeader && !headers.Cookie) {
      headers.Cookie = cookieHeader;
    }
    const res = await originalFetch(url, {
      ...options,
      headers,
      redirect: options.redirect || 'manual',
    });
    this.capture(res);
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return { status: res.status, headers: res.headers, body, setCookies: this.lastSetCookies };
  }
}

let server;
let baseUrl;
let destroyedPublicIds = [];
let revokeCalls = [];
let ssoLinkEmail = 'sso.link.local@operon-test.local';

/**
 * Removes all test-domain User documents cleanly before and after suite execution (Protocol 68).
 */
const purgeTestDomainUsers = async () => {
  await User.deleteMany({ email: TEST_DOMAIN_REGEX });
};

before(async () => {
  await connectDB();
  await purgeTestDomainUsers();

  // Stub strictly outbound third-party API hosts while all loopback Express traffic runs completely live
  globalThis.fetch = async (input, init) => {
    const urlStr = typeof input === 'string' ? input : input?.url || '';
    if (urlStr.startsWith('http://127.0.0.1:')) {
      return originalFetch(input, init);
    }

    if (urlStr.includes('api.cloudinary.com') && urlStr.endsWith('/ping')) {
      return new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (urlStr.includes('api.cloudinary.com') && urlStr.includes('/destroy')) {
      const formParams = new URLSearchParams(String(init?.body || ''));
      destroyedPublicIds.push(formParams.get('public_id'));
      return new Response(JSON.stringify({ result: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (urlStr.includes('api.telegram.org') && urlStr.endsWith('/getMe')) {
      return new Response(
        JSON.stringify({
          ok: true,
          result: { id: 999111, is_bot: true, username: 'operon_test_bot', first_name: 'Operon Test' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (urlStr === 'https://oauth2.googleapis.com/token') {
      const bodyStr = init?.body ? String(init.body) : '';
      if (bodyStr.includes('grant_type=refresh_token')) {
        return new Response(
          JSON.stringify({
            access_token: 'mock_refreshed_drive_access_token',
            expires_in: 3600,
            scope: GOOGLE_OAUTH_CONSTANTS.DRIVE_SCOPES.join(' '),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const accessToken = bodyStr.includes('code=unverified_code')
        ? 'mock_unverified_token'
        : bodyStr.includes('code=link_local_code')
          ? 'mock_link_local_token'
          : 'mock_google_access_token';

      return new Response(
        JSON.stringify({
          access_token: accessToken,
          refresh_token: 'mock_google_refresh_token',
          expires_in: 3600,
          scope: GOOGLE_OAUTH_CONSTANTS.DRIVE_SCOPES.join(' '),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (urlStr === 'https://www.googleapis.com/oauth2/v2/userinfo') {
      const auth = init?.headers?.Authorization || init?.headers?.authorization || '';
      const unverified = auth.includes('mock_unverified_token');
      const isLocalLink = auth.includes('mock_link_local_token');
      return new Response(
        JSON.stringify({
          email: unverified
            ? 'unverified.sso@operon-test.local'
            : isLocalLink
              ? ssoLinkEmail
              : 'sso.verified@operon-test.local',
          verified_email: !unverified,
          given_name: 'Selam',
          family_name: 'Tadesse',
          picture: 'https://lh3.googleusercontent.com/a/test-avatar',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (urlStr.startsWith('https://www.googleapis.com/drive/v3/about')) {
      return new Response(
        JSON.stringify({
          user: {
            emailAddress: 'sso.verified@operon-test.local',
            displayName: 'Selam Tadesse',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (urlStr.startsWith('https://www.googleapis.com/drive/v3/files')) {
      if (init?.method === 'POST') {
        return new Response(JSON.stringify({ id: 'mock_drive_root_folder_1', name: 'Operon Workspace' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ files: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (urlStr.startsWith('https://www.googleapis.com/upload/drive/v3/files')) {
      return new Response(
        JSON.stringify({
          id: 'mock_uploaded_file_123',
          name: 'audit-summary.txt',
          mimeType: 'text/plain',
          webViewLink: 'https://drive.google.com/file/d/mock_uploaded_file_123/view',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (urlStr.includes('oauth2.googleapis.com/revoke')) {
      revokeCalls.push(String(init?.body || ''));
      return new Response('', { status: 200 });
    }

    return originalFetch(input, init);
  };

  await new Promise((resolve) => {
    server = http.createServer(app).listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      resolve();
    });
  });
});

after(async () => {
  globalThis.fetch = originalFetch;
  try {
    await purgeTestDomainUsers();
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  }
});

test('Constants & single-token registration derive { FirstName, lowercase } cleanly and include full Drive scopes', async () => {
  assert.equal(
    GOOGLE_OAUTH_CONSTANTS.DRIVE_SCOPES.includes('https://www.googleapis.com/auth/documents'),
    true
  );
  assert.equal(
    GOOGLE_OAUTH_CONSTANTS.DRIVE_SCOPES.includes('https://www.googleapis.com/auth/spreadsheets'),
    true
  );

  const jar = new CookieJar();
  const badRes = await jar.request(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'dawit@operon-test.local',
      password: 'Password1!',
      firstName: 'ShouldFail',
    }),
  });
  assert.equal(badRes.status, 422);
  assert.equal(badRes.body.errorCode, 'VALIDATION_ERROR');
  assert.equal(Array.isArray(badRes.body.errors), true);

  const okRes = await jar.request(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'dawit@operon-test.local',
      password: 'Password1!',
    }),
  });
  assert.equal(okRes.status, 201);
  assert.equal(okRes.body.success, true);
  assert.equal(okRes.body.user.firstName, 'Dawit');
  assert.equal(okRes.body.user.lastName, 'dawit');
  assert.equal(okRes.body.user.position, '');
  assert.equal('data' in okRes.body, false);

  const dupRes = await jar.request(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'dawit@operon-test.local',
      password: 'Password1!',
    }),
  });
  assert.equal(dupRes.status, 409);
  assert.equal(dupRes.body.errorCode, 'EMAIL_ALREADY_EXISTS');
});

test('Full User lifecycle: cookie auth/refresh/logout, profile, Option A Cloudinary, password, BYOK config, directives & 3-tier delete', async () => {
  const jar = new CookieJar();
  const jar2 = new CookieJar();
  const email = `e2e.${Date.now()}@operon-test.local`;
  const otherEmail = `other.${Date.now()}@operon-test.local`;
  const pwd = 'Password1!';
  const newPwd = 'Password2!';

  try {
    // 1. Register two users & test login + HttpOnly/SameSite=Lax cookies
    const reg = await jar.request(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd }),
    });
    assert.equal(reg.status, 201);

    const regOther = await jar2.request(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: otherEmail, password: pwd }),
    });
    assert.equal(regOther.status, 201);

    const login = await jar.request(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd }),
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.accessToken, undefined);
    assert.equal(login.body.refreshToken, undefined);
    assert.ok(jar.cookies.has('accessToken'));
    assert.ok(jar.cookies.has('refreshToken'));
    assert.ok(login.setCookies.some((c) => c.includes('HttpOnly') && c.includes('SameSite=Lax')));

    // 2. Refresh cookie rotation & negative refresh checks + logout + re-login
    const noRefresh = await originalFetch(`${baseUrl}/auth/refresh`, { method: 'POST' });
    assert.equal(noRefresh.status, 401);
    const noRefreshBody = await noRefresh.json();
    assert.equal(noRefreshBody.errorCode, 'NO_REFRESH_TOKEN');

    const badRefresh = await originalFetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: 'refreshToken=not.a.valid.jwt' },
    });
    assert.equal(badRefresh.status, 401);
    const badRefreshBody = await badRefresh.json();
    assert.equal(badRefreshBody.errorCode, 'INVALID_REFRESH_TOKEN');

    const goodRefresh = await jar.request(`${baseUrl}/auth/refresh`, { method: 'POST' });
    assert.equal(goodRefresh.status, 200);
    assert.equal(goodRefresh.body.user.email, email);

    // Reject raw Bearer fallback when cookies stripped (Protocol 61)
    const noCookieRes = await originalFetch(`${baseUrl}/users/profile`, {
      headers: { Authorization: `Bearer ${jar.cookies.get('accessToken')}` },
    });
    assert.equal(noCookieRes.status, 401);

    // Logout clears cookies cleanly
    const logoutRes = await jar.request(`${baseUrl}/auth/logout`, { method: 'POST' });
    assert.equal(logoutRes.status, 200);
    assert.equal(jar.cookies.size, 0);

    const afterLogoutProfile = await jar.request(`${baseUrl}/users/profile`);
    assert.equal(afterLogoutProfile.status, 401);

    // Re-login to continue authenticated tests
    const relogin = await jar.request(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd }),
    });
    assert.equal(relogin.status, 200);

    // 3. Profile updates + bounds + 409 EMAIL_ALREADY_EXISTS collision
    const emptyProfilePatch = await jar.request(`${baseUrl}/users/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(emptyProfilePatch.status, 422);

    const longPosition = await jar.request(`${baseUrl}/users/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ position: 'x'.repeat(101) }),
    });
    assert.equal(longPosition.status, 422);

    const collisionRes = await jar.request(`${baseUrl}/users/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: otherEmail }),
    });
    assert.equal(collisionRes.status, 409);
    assert.equal(collisionRes.body.errorCode, 'EMAIL_ALREADY_EXISTS');

    const profileUpd = await jar.request(`${baseUrl}/users/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Abebe',
        lastName: 'Kebede',
        position: 'Operations Lead',
      }),
    });
    assert.equal(profileUpd.status, 200);
    assert.equal(profileUpd.body.user.firstName, 'Abebe');
    assert.equal(profileUpd.body.user.position, 'Operations Lead');

    // 4. Cloudinary lifecycle & Option A Avatar upload + delete
    const cldStatusInit = await jar.request(`${baseUrl}/users/integrations/cloudinary/status`);
    assert.equal(cldStatusInit.status, 200);
    assert.equal(cldStatusInit.body.integration.connected, false);

    const cldVerifyMissing = await jar.request(`${baseUrl}/users/integrations/cloudinary/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cloudName: 'test-cloud' }),
    });
    assert.equal(cldVerifyMissing.status, 422);

    const cldVerifyOk = await jar.request(`${baseUrl}/users/integrations/cloudinary/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cloudName: 'test-cloud',
        apiKey: 'cld_key_123',
        apiSecret: 'cld_secret_abc',
      }),
    });
    assert.equal(cldVerifyOk.status, 200);
    assert.equal(cldVerifyOk.body.valid, true);

    const sigBlocked = await jar.request(`${baseUrl}/users/avatar/signature`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(sigBlocked.status, 403);
    assert.equal(sigBlocked.body.errorCode, 'CLOUDINARY_NOT_CONFIGURED');

    const cloudConn = await jar.request(`${baseUrl}/users/integrations/cloudinary/connect`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cloudName: 'test-cloud',
        apiKey: 'cld_key_123',
        apiSecret: 'cld_secret_abc',
      }),
    });
    assert.equal(cloudConn.status, 200);
    assert.equal(cloudConn.body.integration.connected, true);
    assert.equal(cloudConn.body.integration.apiSecret, undefined);

    const sigOk = await jar.request(`${baseUrl}/users/avatar/signature`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(sigOk.status, 200);
    assert.equal(sigOk.body.cloudName, 'test-cloud');

    const badAvatar = await jar.request(`${baseUrl}/users/avatar`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        avatar: 'https://evil.example.com/other/image/upload/v1/operon/avatars/a1.webp',
        avatarPublicId: 'operon/avatars/a1',
      }),
    });
    assert.equal(badAvatar.status, 400);
    assert.equal(badAvatar.body.errorCode, 'INVALID_AVATAR_URL');

    const avatar1 = await jar.request(`${baseUrl}/users/avatar`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        avatar: 'https://res.cloudinary.com/test-cloud/image/upload/v1/operon/avatars/first_avatar.webp',
        avatarPublicId: 'operon/avatars/first_avatar',
      }),
    });
    assert.equal(avatar1.status, 200);

    const avatar2 = await jar.request(`${baseUrl}/users/avatar`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        avatar: 'https://res.cloudinary.com/test-cloud/image/upload/v2/operon/avatars/second_avatar.webp',
        avatarPublicId: 'operon/avatars/second_avatar',
      }),
    });
    assert.equal(avatar2.status, 200);
    assert.equal(destroyedPublicIds.includes('operon/avatars/first_avatar'), true);

    const avatarDel = await jar.request(`${baseUrl}/users/avatar`, { method: 'DELETE' });
    assert.equal(avatarDel.status, 200);
    assert.equal(avatarDel.body.user.avatar, null);
    assert.equal(avatarDel.body.user.avatarPublicId, null);
    assert.equal(destroyedPublicIds.includes('operon/avatars/second_avatar'), true);

    // Toggle Cloudinary pause & disconnect lifecycle
    const cldPause = await jar.request(`${baseUrl}/users/integrations/cloudinary/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: false }),
    });
    assert.equal(cldPause.status, 200);
    assert.equal(cldPause.body.enabled, false);

    const sigPaused = await jar.request(`${baseUrl}/users/avatar/signature`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(sigPaused.status, 403);

    const cldDisconnect = await jar.request(`${baseUrl}/users/integrations/cloudinary/disconnect`, {
      method: 'POST',
    });
    assert.equal(cldDisconnect.status, 200);
    assert.equal(cldDisconnect.body.integration.connected, false);
    const cldDb = await User.findOne({ email }).select('+integrations.cloudinary.apiSecret');
    assert.equal(cldDb.integrations.cloudinary.apiSecret, null);

    // 5. Legacy 404 routes + Agent Config GET/PATCH + BYOK partial preservation
    const purgedPaths = [
      { method: 'PATCH', path: '/users/api-keys', body: { geminiApiKey: 'abc' } },
      { method: 'GET', path: '/auth/google' },
      { method: 'GET', path: '/auth/google/status' },
      { method: 'POST', path: '/auth/google/toggle' },
      { method: 'PATCH', path: '/users/telegram/connect', body: {} },
    ];
    for (const item of purgedPaths) {
      const r = await jar.request(`${baseUrl}${item.path}`, {
        method: item.method,
        ...(item.body
          ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.body) }
          : {}),
      });
      assert.equal(r.status, 404, `Expected 404 on purged route ${item.method} ${item.path}`);
    }

    const agentCfgSnapshot = await jar.request(`${baseUrl}/users/agent-config`);
    assert.equal(agentCfgSnapshot.status, 200);
    assert.ok(agentCfgSnapshot.body.agentConfig);
    assert.ok(agentCfgSnapshot.body.tts);
    assert.ok(agentCfgSnapshot.body.reportTemplates);
    assert.ok(agentCfgSnapshot.body.apiKeys);
    assert.ok(agentCfgSnapshot.body.directives);
    assert.equal(agentCfgSnapshot.body.apiKeys.geminiApiKey, undefined);

    const mismatchedProviderModel = await jar.request(`${baseUrl}/users/agent-config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ defaultProvider: 'google', defaultModel: 'addis-1' }),
    });
    assert.equal(mismatchedProviderModel.status, 422);

    const badGoogleTemp = await jar.request(`${baseUrl}/users/agent-config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ defaultProvider: 'google', defaultTemperature: 2.5 }),
    });
    assert.equal(badGoogleTemp.status, 422);

    const badGoogleBudget = await jar.request(`${baseUrl}/users/agent-config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ defaultProvider: 'google', defaultThinkingBudget: 99999 }),
    });
    assert.equal(badGoogleBudget.status, 422);

    const badAddisTemp = await jar.request(`${baseUrl}/users/agent-config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        defaultProvider: 'addis',
        defaultModel: 'addis-1',
        defaultTemperature: 1.5,
      }),
    });
    assert.equal(badAddisTemp.status, 422);

    const goodConfig = await jar.request(`${baseUrl}/users/agent-config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        defaultProvider: 'addis',
        defaultModel: 'addis-1',
        defaultTemperature: 0.7,
        defaultThinkingBudget: 2048,
        apiKeys: {
          geminiApiKey: 'secret-gemini-123',
          addisApiKey: 'secret-addis-456',
        },
      }),
    });
    assert.equal(goodConfig.status, 200);
    assert.equal(goodConfig.body.agentConfig.defaultThinkingBudget, 0);
    assert.equal(goodConfig.body.apiKeys.hasGeminiKey, true);
    assert.equal(goodConfig.body.apiKeys.hasAddisKey, true);

    const clearAddis = await jar.request(`${baseUrl}/users/agent-config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKeys: { addisApiKey: null } }),
    });
    assert.equal(clearAddis.status, 200);
    assert.equal(clearAddis.body.apiKeys.hasGeminiKey, true);
    assert.equal(clearAddis.body.apiKeys.hasAddisKey, false);

    // 6. Directives (`userInstructions` vs `customInstructions`)
    const legacyDirectives = await jar.request(`${baseUrl}/users/directives`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customInstructions: ['legacy'] }),
    });
    assert.equal(legacyDirectives.status, 422);

    const goodDirectives = await jar.request(`${baseUrl}/users/directives`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        negativeVocabulary: ['actually'],
        phraseMappings: { KPI: 'Key Performance Indicator' },
        userInstructions: ['Keep summaries factual.'],
      }),
    });
    assert.equal(goodDirectives.status, 200);
    assert.equal(goodDirectives.body.directives.phraseMappings.KPI, 'Key Performance Indicator');
    assert.deepEqual(goodDirectives.body.directives.userInstructions, ['Keep summaries factual.']);

    // 7. Password rotation + negative checks + re-login
    const missingCurrentPwd = await jar.request(`${baseUrl}/users/password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword: newPwd, confirmNewPassword: newPwd }),
    });
    assert.equal(missingCurrentPwd.status, 400);
    assert.equal(missingCurrentPwd.body.errorCode, 'CURRENT_PASSWORD_REQUIRED');

    const wrongCurrentPwd = await jar.request(`${baseUrl}/users/password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: 'WrongPassword1!',
        newPassword: newPwd,
        confirmNewPassword: newPwd,
      }),
    });
    assert.equal(wrongCurrentPwd.status, 401);
    assert.equal(wrongCurrentPwd.body.errorCode, 'INVALID_CREDENTIALS');

    const mismatchPwd = await jar.request(`${baseUrl}/users/password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: pwd,
        newPassword: newPwd,
        confirmNewPassword: 'OtherPassword3!',
      }),
    });
    assert.equal(mismatchPwd.status, 422);

    const rotatePwd = await jar.request(`${baseUrl}/users/password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: pwd,
        newPassword: newPwd,
        confirmNewPassword: newPwd,
      }),
    });
    assert.equal(rotatePwd.status, 200);

    const loginNewPwd = await jar.request(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: newPwd }),
    });
    assert.equal(loginNewPwd.status, 200);

    // 8. Account deletion negative cases + Three-Tier deletion
    const badConfirmDel = await jar.request(`${baseUrl}/users/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmation: 'YES', password: newPwd }),
    });
    assert.equal(badConfirmDel.status, 422);

    const missingDelPwd = await jar.request(`${baseUrl}/users/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmation: 'DELETE' }),
    });
    assert.equal(missingDelPwd.status, 400);
    assert.equal(missingDelPwd.body.errorCode, 'PASSWORD_REQUIRED');

    const wrongDelPwd = await jar.request(`${baseUrl}/users/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmation: 'DELETE', password: 'WrongPassword1!' }),
    });
    assert.equal(wrongDelPwd.status, 401);
    assert.equal(wrongDelPwd.body.errorCode, 'INVALID_CREDENTIALS');

    const delAccount = await jar.request(`${baseUrl}/users/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmation: 'DELETE', password: newPwd }),
    });
    assert.equal(delAccount.status, 200);
    assert.equal(jar.cookies.size, 0);
    assert.equal(await User.findOne({ email }), null);
  } finally {
    await User.deleteMany({ email: { $in: [email, otherEmail] } });
  }
});

test('Telegram lifecycle: disconnected toggle 400, -123456789 normalization, @handle, clear via ""/null, malformed 422 & disconnect', async () => {
  const jar = new CookieJar();
  const email = `tg.${Date.now()}@operon-test.local`;
  const pwd = 'Password1!';

  try {
    await jar.request(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd }),
    });
    await jar.request(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd }),
    });

    const toggleDisconnected = await jar.request(`${baseUrl}/users/integrations/telegram/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: false }),
    });
    assert.equal(toggleDisconnected.status, 400);
    assert.equal(toggleDisconnected.body.errorCode, 'INTEGRATION_NOT_CONNECTED');

    const badChannel = await jar.request(`${baseUrl}/users/integrations/telegram/connect`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        botToken: '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ12345',
        managementChatId: 'invalid channel!',
      }),
    });
    assert.equal(badChannel.status, 422);

    const tgToken = '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ12345';
    const tgVerify = await jar.request(`${baseUrl}/users/integrations/telegram/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken: tgToken }),
    });
    assert.equal(tgVerify.status, 200);
    assert.equal(tgVerify.body.details.botUsername, 'operon_test_bot');

    const tgConnect = await jar.request(`${baseUrl}/users/integrations/telegram/connect`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        botToken: tgToken,
        managementChatId: '1234567890',
        maintenanceChatId: '-123456789',
        generalChatId: '@operon_general',
        defaultFormat: 'text',
      }),
    });
    assert.equal(tgConnect.status, 200);
    assert.equal(tgConnect.body.integration.managementChatId, '-1001234567890');
    assert.equal(tgConnect.body.integration.maintenanceChatId, '-100123456789');
    assert.equal(tgConnect.body.integration.generalChatId, '@operon_general');
    assert.equal(tgConnect.body.integration.botToken, undefined);

    // Clear channels via empty string and null without sending botToken
    const tgClearChannels = await jar.request(`${baseUrl}/users/integrations/telegram/connect`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        managementChatId: '',
        maintenanceChatId: null,
        defaultFormat: 'image',
      }),
    });
    assert.equal(tgClearChannels.status, 200);
    assert.equal(tgClearChannels.body.integration.managementChatId, null);
    assert.equal(tgClearChannels.body.integration.maintenanceChatId, null);
    assert.equal(tgClearChannels.body.integration.generalChatId, '@operon_general');
    assert.equal(tgClearChannels.body.integration.defaultFormat, 'image');

    const tgStatus = await jar.request(`${baseUrl}/users/integrations/telegram/status`);
    assert.equal(tgStatus.status, 200);
    assert.equal(tgStatus.body.integration.connected, true);

    const tgDisconnect = await jar.request(`${baseUrl}/users/integrations/telegram/disconnect`, {
      method: 'POST',
    });
    assert.equal(tgDisconnect.status, 200);
    assert.equal(tgDisconnect.body.integration.connected, false);
  } finally {
    await User.deleteOne({ email });
  }
});

test('Google SSO lifecycle: init redirect & open-redirect guard, unverified email rejection, passwordless->both upgrade, local->both link & passwordless delete', async () => {
  const jar = new CookieJar();
  const linkEmail = `sso.link.${Date.now()}@operon-test.local`;
  ssoLinkEmail = linkEmail;

  try {
    // 1. SSO Init (?json=true + 302 + //evil.com returnUrl sanitization)
    const initJson = await jar.request(`${baseUrl}/auth/google/sso?json=true&returnUrl=//evil.com`);
    assert.equal(initJson.status, 200);
    assert.ok(initJson.body.authUrl.includes('accounts.google.com/o/oauth2/v2/auth'));

    const initRedirect = await jar.request(`${baseUrl}/auth/google/sso`);
    assert.equal(initRedirect.status, 302);
    assert.ok(initRedirect.headers.get('location').includes('accounts.google.com'));

    // 2. Callback errors (access_denied, tampered state, spoofed iss, unverified_email)
    const deniedRes = await jar.request(`${baseUrl}/auth/google/sso/callback?error=access_denied`);
    assert.equal(deniedRes.status, 302);
    assert.ok(deniedRes.headers.get('location').includes('/login?error=OAUTH_ACCESS_DENIED'));

    const invalidStateRes = await jar.request(`${baseUrl}/auth/google/sso/callback?code=abc&state=bad`);
    assert.equal(invalidStateRes.status, 302);
    assert.ok(invalidStateRes.headers.get('location').includes('/login?error=INVALID_OAUTH_STATE'));

    const validState = signOAuthStateToken({
      flow: 'sso',
      nonce: crypto.randomUUID(),
      returnUrl: '//evil.com',
    });

    const spoofedIssRes = await jar.request(
      `${baseUrl}/auth/google/sso/callback?state=${encodeURIComponent(validState)}&iss=${encodeURIComponent('https://evil.example')}&code=valid_code`
    );
    assert.equal(spoofedIssRes.status, 302);
    assert.ok(spoofedIssRes.headers.get('location').includes('/login?error=INVALID_OAUTH_STATE'));

    const unverifiedRes = await jar.request(
      `${baseUrl}/auth/google/sso/callback?state=${encodeURIComponent(validState)}&iss=${encodeURIComponent('https://accounts.google.com')}&code=unverified_code`
    );
    assert.equal(unverifiedRes.status, 302);
    assert.ok(unverifiedRes.headers.get('location').includes('/login?error=UNVERIFIED_GOOGLE_EMAIL'));

    // 3. New passwordless Google SSO user -> local login returns 401 SSO_PASSWORD_NOT_SET -> delete without password
    const ssoRes = await jar.request(
      `${baseUrl}/auth/google/sso/callback?state=${encodeURIComponent(validState)}&iss=${encodeURIComponent('https://accounts.google.com')}&code=valid_code&scope=email+profile+openid&authuser=0&prompt=none`
    );
    assert.equal(ssoRes.status, 302);
    assert.ok(ssoRes.headers.get('location').includes('/dashboard?auth=sso'));
    assert.ok(jar.cookies.has('accessToken'));

    const localBlocked = await jar.request(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sso.verified@operon-test.local', password: 'Password1!' }),
    });
    assert.equal(localBlocked.status, 401);
    assert.equal(localBlocked.body.errorCode, 'SSO_PASSWORD_NOT_SET');

    // Passwordless Google user can delete account without password
    const delPasswordless = await jar.request(`${baseUrl}/users/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmation: 'DELETE' }),
    });
    assert.equal(delPasswordless.status, 200);

    // 4. Re-create via SSO then set initial password without currentPassword -> upgrades google -> both
    const ssoRes2 = await jar.request(
      `${baseUrl}/auth/google/sso/callback?state=${encodeURIComponent(validState)}&iss=${encodeURIComponent('https://accounts.google.com')}&code=valid_code`
    );
    assert.equal(ssoRes2.status, 302);

    const setInitialPwd = await jar.request(`${baseUrl}/users/password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword: 'Password1!', confirmNewPassword: 'Password1!' }),
    });
    assert.equal(setInitialPwd.status, 200);
    assert.equal(setInitialPwd.body.user.authProvider, 'both');
    assert.equal(setInitialPwd.body.user.isPasswordSet, true);

    // 5. Existing local account auto-links to 'both' on verified email SSO
    const localJar = new CookieJar();
    await localJar.request(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: linkEmail, password: 'Password1!' }),
    });
    const linkCallback = await localJar.request(
      `${baseUrl}/auth/google/sso/callback?state=${encodeURIComponent(validState)}&iss=${encodeURIComponent('https://accounts.google.com')}&code=link_local_code`
    );
    assert.equal(linkCallback.status, 302);
    assert.ok(linkCallback.headers.get('location').includes('/dashboard?auth=sso'));
    const linkedDoc = await User.findOne({ email: linkEmail });
    assert.equal(linkedDoc.authProvider, 'both');
    assert.equal(mongoose.connection.readyState, 1);
  } finally {
    await User.deleteMany({
      email: { $in: ['sso.verified@operon-test.local', 'unverified.sso@operon-test.local', linkEmail] },
    });
  }
});

test('Google Drive full lifecycle: connect, callback, status, verify w/ expired refresh re-encryption, uploadBufferToDrive, toggle, disconnect & account-delete revoke', async () => {
  const jar = new CookieJar();
  const email = `drive.${Date.now()}@operon-test.local`;
  const pwd = 'Password1!';

  try {
    await jar.request(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd }),
    });
    const loginRes = await jar.request(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd }),
    });
    const userId = loginRes.body.user._id;

    // PATCH /google-drive/connect rejected (422)
    const patchDriveReject = await jar.request(`${baseUrl}/users/integrations/google-drive/connect`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(patchDriveReject.status, 422);

    // Connect initiation (?json=true + returnUrl sanitization)
    const driveInit = await jar.request(
      `${baseUrl}/users/integrations/google-drive/connect?json=true&returnUrl=//evil.com`
    );
    assert.equal(driveInit.status, 200);
    assert.ok(driveInit.body.authUrl.includes('accounts.google.com/o/oauth2/v2/auth'));

    // Negative callbacks (error, bad state, bad iss)
    const deniedCb = await jar.request(`${baseUrl}/users/integrations/google-drive/callback?error=access_denied`);
    assert.equal(deniedCb.status, 302);
    assert.ok(deniedCb.headers.get('location').includes('google_auth=denied'));

    const badStateCb = await jar.request(
      `${baseUrl}/users/integrations/google-drive/callback?code=abc&state=bad`
    );
    assert.equal(badStateCb.status, 302);
    assert.ok(badStateCb.headers.get('location').includes('google_auth=error'));

    const driveState = signOAuthStateToken({
      flow: 'drive',
      userId,
      nonce: crypto.randomUUID(),
      returnUrl: '/profile?tab=cloud-integrations',
    });

    const badIssCb = await jar.request(
      `${baseUrl}/users/integrations/google-drive/callback?code=valid_drive&state=${encodeURIComponent(driveState)}&iss=https://evil.example`
    );
    assert.equal(badIssCb.status, 302);
    assert.ok(badIssCb.headers.get('location').includes('google_auth=error'));

    // Successful OAuth callback
    const okCb = await jar.request(
      `${baseUrl}/users/integrations/google-drive/callback?code=valid_drive&state=${encodeURIComponent(driveState)}&iss=${encodeURIComponent('https://accounts.google.com')}`
    );
    assert.equal(okCb.status, 302);
    assert.ok(okCb.headers.get('location').includes('google_auth=connected'));

    // Status exposes no tokens
    const driveStatus = await jar.request(`${baseUrl}/users/integrations/google-drive/status`);
    assert.equal(driveStatus.status, 200);
    assert.equal(driveStatus.body.integration.connected, true);
    assert.equal(driveStatus.body.integration.accessToken, undefined);
    assert.equal(driveStatus.body.integration.refreshToken, undefined);

    // Expire access token in DB to force refresh & verify encryptSecret re-encryption before User.updateOne
    await User.updateOne({ _id: userId }, { $set: { 'integrations.googleDrive.expiryDate': Date.now() - 10_000 } });

    const driveVerify = await jar.request(`${baseUrl}/users/integrations/google-drive/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(driveVerify.status, 200);
    assert.equal(driveVerify.body.valid, true);

    const refreshedDoc = await User.findById(userId).select('+integrations.googleDrive.accessToken');
    assert.notEqual(refreshedDoc.integrations.googleDrive.accessToken, 'mock_refreshed_drive_access_token');
    assert.equal(
      decryptSecret(refreshedDoc.integrations.googleDrive.accessToken),
      'mock_refreshed_drive_access_token'
    );

    // Direct uploadBufferToDrive service helper check
    const { uploadBufferToDrive } = await import('../../src/services/googleDriveService.js');
    assert.equal(typeof uploadBufferToDrive, 'function');
    const uploaded = await uploadBufferToDrive(userId, {
      buffer: Buffer.from('Operon audit report content'),
      fileName: 'audit-summary.txt',
      mimeType: 'text/plain',
    });
    assert.equal(uploaded.fileId, 'mock_uploaded_file_123');
    assert.equal(uploaded.webViewLink, 'https://drive.google.com/file/d/mock_uploaded_file_123/view');

    // Toggle & Disconnect (calls Google OAuth revoke)
    const toggleOff = await jar.request(`${baseUrl}/users/integrations/google-drive/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: false }),
    });
    assert.equal(toggleOff.status, 200);
    assert.equal(toggleOff.body.enabled, false);

    const revokeCountBefore = revokeCalls.length;
    const disconnectRes = await jar.request(`${baseUrl}/users/integrations/google-drive/disconnect`, {
      method: 'POST',
    });
    assert.equal(disconnectRes.status, 200);
    assert.equal(disconnectRes.body.integration.connected, false);
    assert.equal(revokeCalls.length, revokeCountBefore + 1);

    // Reconnect and confirm Three-Tier account deletion also revokes Google Drive token
    await jar.request(
      `${baseUrl}/users/integrations/google-drive/callback?code=valid_drive&state=${encodeURIComponent(driveState)}&iss=${encodeURIComponent('https://accounts.google.com')}`
    );
    const revokeBeforeDelete = revokeCalls.length;
    const delRes = await jar.request(`${baseUrl}/users/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmation: 'DELETE', password: pwd }),
    });
    assert.equal(delRes.status, 200);
    assert.equal(revokeCalls.length, revokeBeforeDelete + 1);
  } finally {
    await User.deleteOne({ email });
  }
});
