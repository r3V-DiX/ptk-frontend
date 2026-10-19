/**
 * src/tests/csp-security-headers.test.mjs
 *
 * Security test suite for Content Security Policy generator (PTK-003).
 * Validates remediation of weak CSP directives:
 * - Replaces 'unsafe-inline' and wildcard 'https:' with nonce + 'strict-dynamic' in production.
 * - Eliminates 'unsafe-eval' from production script-src.
 * - Strips localhost, 127.0.0.1, and RFC 1918 private IP ranges from production connect-src.
 * - Whitelists required third-party endpoints for Razorpay payment flows.
 * - Enforces object-src 'none', base-uri 'self', frame-ancestors 'none'.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCsp } from '../lib/csp.ts';

function parseCspDirectives(cspString) {
  const directives = {};
  const tokens = cspString.split(';').map((s) => s.trim()).filter(Boolean);
  for (const token of tokens) {
    const parts = token.split(/\s+/);
    const directiveName = parts[0];
    const directiveValues = parts.slice(1);
    directives[directiveName] = directiveValues;
  }
  return directives;
}

describe('PTK-003: Content Security Policy (CSP) Hardening Suite', () => {
  const TEST_NONCE = 'dGVzdC1ub25jZS0xMjM0NQ==';

  describe('Production CSP Enforcement', () => {
    const prodCsp = buildCsp({
      nonce: TEST_NONCE,
      isDev: false,
      backendUrl: 'https://api.pentoolkit.com',
    });
    const directives = parseCspDirectives(prodCsp);

    it('enforces script-src with nonce and strict-dynamic', () => {
      const scriptSrc = directives['script-src'] || [];
      assert.ok(
        scriptSrc.includes(`'nonce-${TEST_NONCE}'`),
        'script-src must include the per-request nonce'
      );
      assert.ok(
        scriptSrc.includes(`'strict-dynamic'`),
        'script-src must include strict-dynamic'
      );
    });

    it('strictly forbids unsafe-inline and unsafe-eval in production script-src', () => {
      const scriptSrc = directives['script-src'] || [];
      assert.ok(
        !scriptSrc.includes(`'unsafe-inline'`),
        'Production script-src must NEVER contain \'unsafe-inline\''
      );
      assert.ok(
        !scriptSrc.includes(`'unsafe-eval'`),
        'Production script-src must NEVER contain \'unsafe-eval\''
      );
    });

    it('strictly forbids wildcard https: scheme in production script-src', () => {
      const scriptSrc = directives['script-src'] || [];
      assert.ok(
        !scriptSrc.includes('https:'),
        'Production script-src must NEVER allow blanket wildcard https:'
      );
    });

    it('strictly forbids private IP ranges and localhost in production connect-src', () => {
      const connectSrc = (directives['connect-src'] || []).join(' ');
      assert.ok(!connectSrc.includes('127.0.0.1'), 'Must not leak 127.0.0.1');
      assert.ok(!connectSrc.includes('localhost'), 'Must not leak localhost');
      assert.ok(!connectSrc.includes('192.168.'), 'Must not leak 192.168.*');
      assert.ok(!connectSrc.includes('10.'), 'Must not leak 10.*');
      assert.ok(!connectSrc.includes('172.16.'), 'Must not leak 172.16.*');
      assert.ok(!connectSrc.includes('172.31.'), 'Must not leak 172.31.*');
      assert.ok(
        !directives['connect-src'].includes('https:'),
        'Production connect-src must not allow wildcard https:'
      );
    });

    it('restricts connect-src to self, explicit backend, and Razorpay APIs', () => {
      const connectSrc = directives['connect-src'] || [];
      assert.ok(connectSrc.includes(`'self'`), 'connect-src must allow self');
      assert.ok(connectSrc.includes('https://api.pentoolkit.com'), 'connect-src must allow backend URL');
      assert.ok(connectSrc.includes('https://api.razorpay.com'), 'connect-src must allow Razorpay API');
      assert.ok(connectSrc.includes('https://lumberjack.razorpay.com'), 'connect-src must allow Razorpay telemetry');
      assert.ok(connectSrc.includes('https://*.razorpay.com'), 'connect-src must allow Razorpay wildcard subdomain');
    });

    it('enforces object-src none, base-uri self, and frame-ancestors none', () => {
      assert.deepEqual(directives['object-src'], [`'none'`], 'object-src must be \'none\'');
      assert.deepEqual(directives['base-uri'], [`'self'`], 'base-uri must be \'self\'');
      assert.deepEqual(directives['frame-ancestors'], [`'none'`], 'frame-ancestors must be \'none\'');
    });

    it('whitelists Razorpay checkout domains for payment iframes', () => {
      const frameSrc = directives['frame-src'] || [];
      assert.ok(frameSrc.includes('https://checkout.razorpay.com'), 'frame-src must allow Razorpay checkout');
      assert.ok(frameSrc.includes('https://api.razorpay.com'), 'frame-src must allow Razorpay api');
    });
  });

  describe('Development Mode Permissions', () => {
    const devCsp = buildCsp({
      nonce: TEST_NONCE,
      isDev: true,
      backendUrl: 'http://localhost:8000',
    });
    const directives = parseCspDirectives(devCsp);

    it('permits unsafe-eval in development for React/Next.js HMR source maps', () => {
      const scriptSrc = directives['script-src'] || [];
      assert.ok(
        scriptSrc.includes(`'unsafe-eval'`),
        'Development mode should allow unsafe-eval for dev tooling'
      );
    });

    it('permits localhost connection endpoints in development', () => {
      const connectSrc = (directives['connect-src'] || []).join(' ');
      assert.ok(
        connectSrc.includes('localhost'),
        'Development connect-src should allow localhost'
      );
      assert.ok(
        connectSrc.includes('127.0.0.1'),
        'Development connect-src should allow 127.0.0.1'
      );
    });
  });

  describe('Edge Cases & Sanitization', () => {
    it('normalizes backend URLs with trailing slashes', () => {
      const csp = buildCsp({
        nonce: TEST_NONCE,
        isDev: false,
        backendUrl: 'https://backend.pentoolkit.com///',
      });
      const directives = parseCspDirectives(csp);
      const connectSrc = directives['connect-src'] || [];
      assert.ok(
        connectSrc.includes('https://backend.pentoolkit.com'),
        'Trailing slashes must be stripped'
      );
      assert.ok(
        !connectSrc.some((item) => item.endsWith('/')),
        'No connect-src target should retain a trailing slash'
      );
    });

    it('handles empty backendUrl gracefully without inserting empty strings', () => {
      const csp = buildCsp({
        nonce: TEST_NONCE,
        isDev: false,
        backendUrl: '',
      });
      const directives = parseCspDirectives(csp);
      const connectSrc = directives['connect-src'] || [];
      assert.ok(!connectSrc.includes(''), 'No empty string token in connect-src');
    });

    it('normalizes backendUrl with path to pure origin', () => {
      const csp = buildCsp({
        nonce: TEST_NONCE,
        isDev: false,
        backendUrl: 'https://api.pentoolkit.com/v2/scans',
      });
      const directives = parseCspDirectives(csp);
      const connectSrc = directives['connect-src'] || [];
      assert.ok(
        connectSrc.includes('https://api.pentoolkit.com'),
        'Must extract origin https://api.pentoolkit.com'
      );
      assert.ok(
        !connectSrc.includes('https://api.pentoolkit.com/v2/scans'),
        'Must not contain subpath in connect-src'
      );
    });

    it('enforces worker-src self blob:', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false });
      const directives = parseCspDirectives(csp);
      assert.deepEqual(
        directives['worker-src'],
        [`'self'`, 'blob:'],
        'worker-src must allow self and blob: for client workers'
      );
    });

    it('enforces upgrade-insecure-requests in production and omits in development', () => {
      const prodCsp = buildCsp({ nonce: TEST_NONCE, isDev: false });
      assert.ok(
        prodCsp.includes('upgrade-insecure-requests'),
        'Production must contain upgrade-insecure-requests'
      );

      const devCsp = buildCsp({ nonce: TEST_NONCE, isDev: true });
      assert.ok(
        !devCsp.includes('upgrade-insecure-requests'),
        'Development mode must NOT contain upgrade-insecure-requests'
      );
    });

    it('whitelists Google Fonts preconnect and Sentry in connect-src', () => {
      const csp = buildCsp({ nonce: TEST_NONCE, isDev: false });
      const directives = parseCspDirectives(csp);
      const connectSrc = directives['connect-src'] || [];
      assert.ok(connectSrc.includes('https://fonts.googleapis.com'), 'Allows fonts.googleapis.com preconnect');
      assert.ok(connectSrc.includes('https://fonts.gstatic.com'), 'Allows fonts.gstatic.com preconnect');
      assert.ok(connectSrc.includes('https://*.ingest.sentry.io'), 'Allows Sentry ingest');
      assert.ok(connectSrc.includes('https://*.sentry.io'), 'Allows Sentry root domain');
    });

    it('ensures matcher allows routes containing dots in params while bypassing static files', () => {
      const matcherRegex = /^\/((?!api|_next\/static|_next\/image|favicon\.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|ttf|eot|map|json|txt|xml|pdf)$).*)$/;
      // Page routes containing dots in slugs / domain parameters
      assert.ok(matcherRegex.test('/dashboard/targets/example.com'), 'Target with domain must hit middleware');
      assert.ok(matcherRegex.test('/tools/dns-lookup/sub.domain.co.uk'), 'Domain param must hit middleware');
      assert.ok(matcherRegex.test('/users/alice.bob/profile'), 'User with dot must hit middleware');
      // Actual static files must be excluded
      assert.ok(!matcherRegex.test('/icon.svg'), 'Static SVG must skip middleware');
      assert.ok(!matcherRegex.test('/logo.png'), 'Static PNG must skip middleware');
      assert.ok(!matcherRegex.test('/_next/static/chunks/main.js'), 'Static JS must skip middleware');
      assert.ok(!matcherRegex.test('/styles/app.css'), 'Static CSS must skip middleware');
    });
  });
});
