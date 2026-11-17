/**
 * src/tests/security-headers-deduplication.test.mjs
 *
 * Security test suite for PTK-007 (Duplicated / Conflicting Security Headers).
 * Validates:
 * 1. next.config.ts emits canonical security headers with zero internal duplication.
 * 2. X-Frame-Options is strictly 'DENY' and never 'SAMEORIGIN'.
 * 3. Strict-Transport-Security is strictly 63072000 (2 years) with includeSubDomains and preload.
 * 4. poweredByHeader is disabled to prevent leaking X-Powered-By.
 * 5. Middleware and CSP enforce frame-ancestors 'none' for robust clickjacking mitigation.
 * 6. Header validation logic correctly detects and rejects duplicated or contradictory header values.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import nextConfig, { securityHeaders } from '../../next.config.ts';
import { buildCsp } from '../lib/csp.ts';

/**
 * Validates whether a response header value contains conflicting or duplicated directives.
 */
function inspectHeaderForDuplication(headerName, headerValue) {
  if (typeof headerValue !== 'string') {
    return { isDuplicate: false, isContradictory: false };
  }

  const normalized = headerValue.trim();
  const parts = normalized.split(',').map((p) => p.trim());

  if (parts.length <= 1) {
    return { isDuplicate: false, isContradictory: false, parts };
  }

  // Check for exact duplicates like "nosniff, nosniff"
  const uniqueParts = new Set(parts.map((p) => p.toLowerCase()));
  const isDuplicate = uniqueParts.size < parts.length;

  // Check for contradictory values
  let isContradictory = false;
  if (headerName.toLowerCase() === 'x-frame-options') {
    const hasDeny = parts.some((p) => p.toUpperCase() === 'DENY');
    const hasSameOrigin = parts.some((p) => p.toUpperCase() === 'SAMEORIGIN');
    if (hasDeny && hasSameOrigin) {
      isContradictory = true;
    }
  }

  if (headerName.toLowerCase() === 'strict-transport-security') {
    const maxAgeMatches = parts.filter((p) => /max-age=\d+/i.test(p));
    if (maxAgeMatches.length > 1) {
      isContradictory = true;
    }
  }

  return { isDuplicate, isContradictory, parts };
}

describe('PTK-007: Security Headers Deduplication & Single-Layer Enforcement Suite', () => {
  describe('next.config.ts Canonical Security Headers', () => {
    it('defines each security header exactly once with no duplicated keys', () => {
      assert.ok(Array.isArray(securityHeaders), 'securityHeaders must be an array');
      assert.ok(securityHeaders.length > 0, 'securityHeaders must not be empty');

      const seenKeys = new Set();
      for (const entry of securityHeaders) {
        const lowerKey = entry.key.toLowerCase();
        assert.ok(
          !seenKeys.has(lowerKey),
          `Header '${entry.key}' is duplicated in securityHeaders definition`
        );
        seenKeys.add(lowerKey);
      }
    });

    it('enforces X-Frame-Options strictly as DENY (rejects SAMEORIGIN)', () => {
      const frameOptions = securityHeaders.find(
        (h) => h.key.toLowerCase() === 'x-frame-options'
      );
      assert.ok(frameOptions, 'X-Frame-Options must be present in securityHeaders');
      assert.equal(
        frameOptions.value,
        'DENY',
        'X-Frame-Options must be strictly "DENY" to avoid clickjacking'
      );
      assert.notEqual(
        frameOptions.value.toUpperCase(),
        'SAMEORIGIN',
        'X-Frame-Options must NOT be "SAMEORIGIN"'
      );
    });

    it('enforces Strict-Transport-Security with 2-year max-age, includeSubDomains, and preload', () => {
      const hsts = securityHeaders.find(
        (h) => h.key.toLowerCase() === 'strict-transport-security'
      );
      assert.ok(hsts, 'Strict-Transport-Security must be configured');
      assert.ok(hsts.value.includes('max-age=63072000'), 'HSTS must specify max-age=63072000');
      assert.ok(hsts.value.includes('includeSubDomains'), 'HSTS must include subdomains');
      assert.ok(hsts.value.includes('preload'), 'HSTS must specify preload');

      const inspection = inspectHeaderForDuplication('strict-transport-security', hsts.value);
      assert.equal(inspection.isContradictory, false, 'HSTS must not contain contradictory max-ages');
    });

    it('enforces X-Content-Type-Options nosniff and Referrer-Policy strict-origin-when-cross-origin', () => {
      const nosniff = securityHeaders.find(
        (h) => h.key.toLowerCase() === 'x-content-type-options'
      );
      assert.ok(nosniff, 'X-Content-Type-Options must be present');
      assert.equal(nosniff.value, 'nosniff');

      const referrer = securityHeaders.find(
        (h) => h.key.toLowerCase() === 'referrer-policy'
      );
      assert.ok(referrer, 'Referrer-Policy must be present');
      assert.equal(referrer.value, 'strict-origin-when-cross-origin');
    });

    it('PTK-010: disables poweredByHeader in NextConfig to prevent X-Powered-By leakage', () => {
      assert.equal(
        nextConfig.poweredByHeader,
        false,
        'poweredByHeader must be explicitly set to false to prevent technology disclosure (PTK-010)'
      );
      const poweredBy = securityHeaders.find(
        (h) => h.key.toLowerCase() === 'x-powered-by'
      );
      assert.equal(poweredBy, undefined, 'securityHeaders must never emit X-Powered-By');
    });

    it('applies headers() correctly to all routes /(.*)', async () => {
      assert.ok(typeof nextConfig.headers === 'function', 'headers() must be defined');
      const routeHeaders = await nextConfig.headers();
      assert.ok(Array.isArray(routeHeaders), 'headers() must return an array');

      const rootRoute = routeHeaders.find((r) => r.source === '/(.*)');
      assert.ok(rootRoute, 'Route source "/(.*)" must exist to cover all endpoints');
      assert.deepEqual(rootRoute.headers, securityHeaders);
    });
  });

  describe('Header Duplication & Contradiction Detection Logic', () => {
    it('detects contradictory X-Frame-Options (DENY, SAMEORIGIN)', () => {
      const result = inspectHeaderForDuplication('X-Frame-Options', 'DENY, SAMEORIGIN');
      assert.equal(result.isContradictory, true, 'Must identify DENY, SAMEORIGIN as contradictory');
    });

    it('detects duplicate headers (nosniff, nosniff)', () => {
      const result = inspectHeaderForDuplication('X-Content-Type-Options', 'nosniff, nosniff');
      assert.equal(result.isDuplicate, true, 'Must detect duplicate nosniff');
    });

    it('detects conflicting Strict-Transport-Security max-age values', () => {
      const conflictingHsts =
        'max-age=63072000; includeSubDomains; preload, max-age=31536000; includeSubDomains';
      const result = inspectHeaderForDuplication('Strict-Transport-Security', conflictingHsts);
      assert.equal(result.isContradictory, true, 'Must flag conflicting HSTS max-ages');
    });

    it('passes single canonical values without flagging', () => {
      const validHsts = inspectHeaderForDuplication(
        'Strict-Transport-Security',
        'max-age=63072000; includeSubDomains; preload'
      );
      assert.equal(validHsts.isDuplicate, false);
      assert.equal(validHsts.isContradictory, false);

      const validFrame = inspectHeaderForDuplication('X-Frame-Options', 'DENY');
      assert.equal(validFrame.isDuplicate, false);
      assert.equal(validFrame.isContradictory, false);
    });
  });

  describe('Clickjacking Mitigation Synergy (CSP frame-ancestors + X-Frame-Options)', () => {
    it('enforces CSP frame-ancestors none in conjunction with X-Frame-Options DENY', () => {
      const csp = buildCsp({ nonce: 'test-nonce-ptk-007', isDev: false });
      assert.ok(
        csp.includes("frame-ancestors 'none'"),
        'CSP must enforce frame-ancestors \'none\' to neutralize clickjacking regardless of legacy proxy headers'
      );
    });
  });
});
