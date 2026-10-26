/**
 * src/tests/csp-websocket-origin.test.mjs
 *
 * Regression tests for the CSP WebSocket-origin narrowing fix (Fix C).
 *
 * Before the fix, production connect-src contained the bare scheme wildcard `wss:`,
 * which allows WebSocket connections to any host. The fix derives an explicit
 * `wss://<backend-host>` origin from the same backendOrigin used for API calls.
 *
 * Properties verified:
 *   1. Production CSP no longer contains bare `wss:` wildcard.
 *   2. Production CSP contains the exact WSS origin matching the backend.
 *   3. The WSS origin is derived correctly from http:// and https:// inputs.
 *   4. Development CSP still permits bare `ws:` and `wss:` (local dev flexibility).
 *   5. Empty backend URL falls back gracefully without inserting an invalid source.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCsp } from '../lib/csp.ts';

const TEST_NONCE = 'dGVzdC1ub25jZS13c3Mtb3JpZ2lu';

function getConnectSrc(cspString) {
  const token = cspString.split(';').map(s => s.trim()).find(s => s.startsWith('connect-src'));
  return token ? token.slice('connect-src '.length).split(/\s+/) : [];
}

describe('CSP Fix C — WebSocket origin narrowing', () => {

  describe('Production: bare wss: wildcard is removed', () => {
    it('does not contain bare wss: scheme wildcard for https backend', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false, backendUrl: 'https://staging.pentoolkit.com' });
      const connectSrc = getConnectSrc(csp).join(' ');
      assert.ok(!connectSrc.split(/\s+/).includes('wss:'),
        'Production connect-src must not contain bare wss: wildcard');
    });

    it('does not contain bare wss: scheme wildcard for production backend', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false, backendUrl: 'https://pentoolkit.com' });
      const connectSrc = getConnectSrc(csp).join(' ');
      assert.ok(!connectSrc.split(/\s+/).includes('wss:'),
        'Production connect-src must not contain bare wss: wildcard');
    });
  });

  describe('Production: explicit WSS origin present and correct', () => {
    it('includes wss://staging.pentoolkit.com for staging backend', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false, backendUrl: 'https://staging.pentoolkit.com' });
      const connectSrc = getConnectSrc(csp);
      assert.ok(connectSrc.includes('wss://staging.pentoolkit.com'),
        'Production connect-src must include wss://staging.pentoolkit.com');
    });

    it('includes wss://pentoolkit.com for production backend', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false, backendUrl: 'https://pentoolkit.com' });
      const connectSrc = getConnectSrc(csp);
      assert.ok(connectSrc.includes('wss://pentoolkit.com'),
        'Production connect-src must include wss://pentoolkit.com');
    });

    it('includes ws:// for http backend (e.g. local Docker)', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false, backendUrl: 'http://backend:8000' });
      const connectSrc = getConnectSrc(csp);
      assert.ok(connectSrc.includes('ws://backend:8000'),
        'Production connect-src must include ws://backend:8000 for http backend');
    });
  });

  describe('Production: WSS origin matches backend HTTP origin exactly (same host)', () => {
    it('wss origin and https origin share the same host', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false, backendUrl: 'https://staging.pentoolkit.com' });
      const connectSrc = getConnectSrc(csp);
      assert.ok(connectSrc.includes('https://staging.pentoolkit.com'), 'HTTPS origin must be present');
      assert.ok(connectSrc.includes('wss://staging.pentoolkit.com'), 'WSS origin must be present');
      // Verify they share the same host — connection goes to the same server for both
      assert.ok(
        connectSrc.find(s => s === 'wss://staging.pentoolkit.com') &&
        connectSrc.find(s => s === 'https://staging.pentoolkit.com'),
        'Both origins must point to the same host'
      );
    });
  });

  describe('Development: permissive ws: and wss: wildcards preserved', () => {
    it('dev CSP retains bare ws: wildcard for local dev hot-reload', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: true, backendUrl: 'http://localhost:8000' });
      const connectSrc = getConnectSrc(csp).join(' ');
      assert.ok(connectSrc.includes('ws:'), 'Dev connect-src must retain ws: for hot-reload');
      assert.ok(connectSrc.includes('wss:'), 'Dev connect-src must retain wss: for local HTTPS');
    });
  });

  describe('Empty backend URL: graceful fallback', () => {
    it('does not insert an empty or invalid source token when backendUrl is empty', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false, backendUrl: '' });
      const connectSrc = getConnectSrc(csp);
      // Empty wsOrigin should not insert a bare empty string as a token
      assert.ok(!connectSrc.includes(''), 'Empty string must not appear as a connect-src token');
      // Self should still be present
      assert.ok(connectSrc.includes("'self'"), 'connect-src must still include self');
    });
  });
});
