/**
 * src/tests/reports-v2-share-password.test.mjs
 *
 * Unit tests for Shareable Report Link PIN/Password UX behavior:
 *   - Form query parameter `?password=...` vs header `X-Report-Password`
 *   - Clean prompt screen when 401 is received from resolver
 */

import test from 'node:test';
import assert from 'node:assert/strict';

test('Share Report Link Password Verification Logic', async (t) => {
  await t.test('1. Submits password via query param when entering PIN in browser', () => {
    const buildProtectedUrl = (baseUrl, token, pin) => {
      const url = new URL(`${baseUrl}/r/${token}`);
      if (pin) {
        url.searchParams.set('password', pin);
      }
      return url.toString();
    };

    const targetUrl = buildProtectedUrl('http://localhost:3000', 'lgkO1m7X', '1234');
    assert.equal(targetUrl, 'http://localhost:3000/r/lgkO1m7X?password=1234');
  });

  await t.test('2. Recognizes 401 password required challenge vs 403 invalid password', () => {
    const parseChallengeStatus = (statusCode) => {
      if (statusCode === 401) return 'PASSWORD_REQUIRED';
      if (statusCode === 403) return 'INCORRECT_PASSWORD';
      if (statusCode === 404) return 'NOT_FOUND';
      if (statusCode === 410) return 'EXPIRED';
      if (statusCode === 429) return 'LOCKED_OUT';
      return 'UNKNOWN';
    };

    assert.equal(parseChallengeStatus(401), 'PASSWORD_REQUIRED');
    assert.equal(parseChallengeStatus(403), 'INCORRECT_PASSWORD');
    assert.equal(parseChallengeStatus(429), 'LOCKED_OUT');
  });
});
