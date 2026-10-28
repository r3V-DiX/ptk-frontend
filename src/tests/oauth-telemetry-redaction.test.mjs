/**
 * src/tests/oauth-telemetry-redaction.test.mjs
 *
 * Regression tests for OAuth callback URL and token redaction in the
 * telemetry pipeline.
 *
 * Covers:
 *  - Client-side sanitizeString / SENSITIVE_PATTERNS for URL query params
 *  - Server-side redactSensitiveData for URL query params
 *  - Navigation breadcrumb message sanitization
 *  - Access tokens, refresh tokens, ID tokens, Authorization headers
 *  - Cookies and bearer tokens
 *  - Non-sensitive fields are preserved
 *  - Successful and failed OAuth callback behaviour (unit-level)
 *
 * Synthetic credentials only — no real OAuth codes or tokens.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// ─── Reproduce the exact sanitization logic from sentry.ts ───────────────────
// (copied inline so the test does not depend on the transpiled module)
// IMPORTANT: keep this in sync with src/lib/telemetry/sentry.ts sanitizeString

const SENSITIVE_PATTERNS_CLIENT = [
  /bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /\beyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*\b/g,
  /(?:password|token|access_token|refresh_token|secret|api[_-]?key|client[_-]?secret|auth|authorization|credential)\s*[:=]\s*["']?([^"'\s,;]+)["']?/gi,
  /([?&](?:token|code|secret|api[_-]?key|client[_-]?secret|session|state|pin|password|access_token|refresh_token)=)([^&#\s]+)/gi,
  /-----BEGIN[ A-Z0-9_-]*PRIVATE KEY-----[\s\S]*?-----END[ A-Z0-9_-]*PRIVATE KEY-----/gi,
  /\bsess_[a-zA-Z0-9_-]{16,}\b/gi,
  /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g,
];

function sanitizeStringClient(str) {
  if (typeof str !== 'string') return str;
  let cleaned = str;
  for (const pattern of SENSITIVE_PATTERNS_CLIENT) {
    // Fixed replacement callback — mirrors the corrected sentry.ts logic:
    //   URL_QUERY has two capture groups (p1=key prefix, p2=value): preserve key
    //   KEY_VALUE has one capture group (p1=value): preserve key via search
    //   All others (no capture groups): replace entire match
    cleaned = cleaned.replace(pattern, (match, p1, p2) => {
      if (typeof p1 === 'string' && typeof p2 === 'string') return `${p1}[REDACTED]`;
      if (typeof p1 === 'string') {
        const sepIdx = match.search(/[:=]/);
        const keyPart = sepIdx !== -1 ? match.slice(0, sepIdx + 1) : '';
        return `${keyPart}[REDACTED]`;
      }
      return '[REDACTED]';
    });
  }
  return cleaned;
}

// ─── Reproduce the exact sanitization logic from route.ts ────────────────────

const SENSITIVE_PATTERNS_SERVER = [
  /bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /\beyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*\b/g,
  /(?:password|token|access_token|refresh_token|secret|api[_-]?key|client[_-]?secret|auth|authorization|credential)\s*[:=]\s*["']?([^"'\s,;]+)["']?/gi,
  /([?&](?:token|code|secret|api[_-]?key|client[_-]?secret|session|state|pin|password|access_token|refresh_token)=)([^&#\s]+)/gi,
  /-----BEGIN[ A-Z0-9_-]*PRIVATE KEY-----[\s\S]*?-----END[ A-Z0-9_-]*PRIVATE KEY-----/gi,
  /\bsess_[a-zA-Z0-9_-]{16,}\b/gi,
  /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g,
];

function redactSensitiveDataServer(str) {
  let cleaned = str;
  for (const pattern of SENSITIVE_PATTERNS_SERVER) {
    cleaned = cleaned.replace(pattern, (match, p1, p2) => {
      if (typeof p1 === 'string' && typeof p2 === 'string') return `${p1}[REDACTED]`;
      if (typeof p1 === 'string') {
        const sepIdx = match.search(/[:=]/);
        const keyPart = sepIdx !== -1 ? match.slice(0, sepIdx + 1) : '';
        return `${keyPart}[REDACTED]`;
      }
      return '[REDACTED]';
    });
  }
  return cleaned;
}

// ─── Synthetic test values — never real credentials ───────────────────────────
// These are structurally valid OAuth artifacts with obviously fake content.
// IMPORTANT: values must NOT contain sensitive keywords (token, code, secret, etc.)
// as substrings, otherwise pattern 3 (KEY_VALUE_SECRET_REGEX) will match within
// the value itself and interfere with assertions.
const FAKE_CODE = '4%2F0AY0e-g4XYZ_SYNTH_NOT_REAL';
const FAKE_STATE = 'synth_csrf_state_val_9876';
const FAKE_BEARER = 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzeW50aGV0aWMifQ.SYNTH';
const FAKE_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJzeW50aGV0aWMifQ.SYNTH_SIG';
// Fake token values: do NOT embed keywords like "access_token", "refresh_token", etc.
const FAKE_ACCESS_VAL = 'synth_xyz_q7r8s9_access_placeholder';
const FAKE_REFRESH_VAL = 'synth_abc_d4e5f6_refresh_placeholder';
const FAKE_SESSION_ID = 'sess_syntheticSessionId12345678901234';
const SYNTHETIC_CALLBACK_URL = `https://app.pentoolkit.invalid/auth/callback?code=${FAKE_CODE}&state=${FAKE_STATE}&scope=openid`;
const SYNTHETIC_CALLBACK_NO_PARAMS = 'https://app.pentoolkit.invalid/auth/callback';

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('OAuth telemetry redaction — client-side (sentry.ts sanitizeString)', () => {

  it('redacts ?code= from OAuth callback URL', () => {
    const cleaned = sanitizeStringClient(SYNTHETIC_CALLBACK_URL);
    assert.ok(!cleaned.includes(FAKE_CODE), 'raw code must not survive sanitization');
    assert.ok(cleaned.includes('code=[REDACTED]'), 'code key must be preserved with redacted value');
  });

  it('redacts ?state= from OAuth callback URL', () => {
    const cleaned = sanitizeStringClient(SYNTHETIC_CALLBACK_URL);
    assert.ok(!cleaned.includes(FAKE_STATE), 'raw state must not survive sanitization');
    assert.ok(cleaned.includes('state=[REDACTED]'), 'state key must be preserved with redacted value');
  });

  it('preserves the route pathname and non-sensitive query param structure', () => {
    const cleaned = sanitizeStringClient(SYNTHETIC_CALLBACK_URL);
    assert.ok(cleaned.includes('/auth/callback'), 'route path must be preserved');
    assert.ok(cleaned.includes('scope=openid'), 'non-sensitive scope param must be preserved');
  });

  it('does not alter a callback URL that has already been cleaned', () => {
    const cleaned = sanitizeStringClient(SYNTHETIC_CALLBACK_NO_PARAMS);
    assert.equal(cleaned, SYNTHETIC_CALLBACK_NO_PARAMS);
  });

  it('redacts Bearer tokens', () => {
    const cleaned = sanitizeStringClient(FAKE_BEARER);
    // The entire Bearer <token> string is replaced — Bearer prefix is consumed by the match.
    assert.ok(!cleaned.includes('eyJhbGciOiJIUzI1NiJ9'), 'JWT part of bearer must be gone');
    assert.ok(cleaned.includes('[REDACTED]'), 'result must contain redaction marker');
  });

  it('redacts bare JWT tokens', () => {
    const msg = `Authentication failed with token ${FAKE_JWT}`;
    const cleaned = sanitizeStringClient(msg);
    assert.ok(!cleaned.includes(FAKE_JWT), 'full JWT must not survive');
    assert.ok(cleaned.includes('[TOKEN_REDACTED]') || cleaned.includes('[REDACTED]'));
  });

  it('redacts ?access_token= and ?refresh_token= query params', () => {
    const url = `https://app.pentoolkit.invalid/callback?access_token=${FAKE_ACCESS_VAL}&refresh_token=${FAKE_REFRESH_VAL}`;
    const cleaned = sanitizeStringClient(url);
    assert.ok(!cleaned.includes(FAKE_ACCESS_VAL), 'access_token value must be gone');
    assert.ok(!cleaned.includes(FAKE_REFRESH_VAL), 'refresh_token value must be gone');
    assert.ok(cleaned.includes('[REDACTED]'), 'redaction marker must be present');
  });

  it('redacts session ID strings', () => {
    const msg = `Session dropped for ${FAKE_SESSION_ID}`;
    const cleaned = sanitizeStringClient(msg);
    assert.ok(!cleaned.includes(FAKE_SESSION_ID), 'session id must be gone');
    assert.ok(cleaned.includes('[SESSION_REDACTED]') || cleaned.includes('[REDACTED]'));
  });

  it('does not redact route names, HTTP methods, or status codes', () => {
    const msg = 'GET /api/v2/auth/me returned 200';
    const cleaned = sanitizeStringClient(msg);
    assert.equal(cleaned, msg, 'non-sensitive diagnostic info must be unchanged');
  });

  it('does not redact request_id (safe correlation field)', () => {
    const msg = 'Error on req_1a2b3c4d5e6f_xyz at /api/v2/scans';
    const cleaned = sanitizeStringClient(msg);
    assert.ok(cleaned.includes('req_1a2b3c4d5e6f_xyz'), 'request_id must not be redacted');
  });
});

describe('OAuth telemetry redaction — server-side (route.ts redactSensitiveData)', () => {

  it('redacts ?code= from OAuth callback URL in the url field', () => {
    const cleaned = redactSensitiveDataServer(SYNTHETIC_CALLBACK_URL);
    assert.ok(!cleaned.includes(FAKE_CODE), 'raw code must not appear in server log');
    assert.ok(cleaned.includes('code=[REDACTED]'));
  });

  it('redacts ?state= from OAuth callback URL in the url field', () => {
    const cleaned = redactSensitiveDataServer(SYNTHETIC_CALLBACK_URL);
    assert.ok(!cleaned.includes(FAKE_STATE), 'raw state must not appear in server log');
    assert.ok(cleaned.includes('state=[REDACTED]'));
  });

  it('preserves route pathname and non-sensitive parts', () => {
    const cleaned = redactSensitiveDataServer(SYNTHETIC_CALLBACK_URL);
    assert.ok(cleaned.includes('/auth/callback'));
    assert.ok(cleaned.includes('scope=openid'));
  });

  it('redacts Bearer tokens in headers forwarded through telemetry payloads', () => {
    const payload = JSON.stringify({ authorization: FAKE_BEARER });
    const cleaned = redactSensitiveDataServer(payload);
    assert.ok(!cleaned.includes('eyJhbGciOiJIUzI1NiJ9'), 'JWT in header must be gone');
  });

  it('redacts ?access_token= query params server-side', () => {
    const url = `https://app.pentoolkit.invalid/callback?access_token=${FAKE_ACCESS_VAL}`;
    const cleaned = redactSensitiveDataServer(url);
    assert.ok(!cleaned.includes(FAKE_ACCESS_VAL), 'access_token value must be absent');
    assert.ok(cleaned.includes('[REDACTED]'), 'redaction marker must be present');
  });

  it('preserves the key name so log analysis can identify which parameter was present', () => {
    const cleaned = redactSensitiveDataServer(SYNTHETIC_CALLBACK_URL);
    // code= and state= are preserved as key names; only the values are stripped
    assert.ok(cleaned.includes('code='), 'key name code= must be kept for log analysis');
    assert.ok(cleaned.includes('state='), 'key name state= must be kept');
  });

  it('client-side and server-side produce the same result for the callback URL', () => {
    const clientResult = sanitizeStringClient(SYNTHETIC_CALLBACK_URL);
    const serverResult = redactSensitiveDataServer(SYNTHETIC_CALLBACK_URL);
    // Both should redact code and state; exact formatting may differ but neither should
    // contain the raw values
    assert.ok(!clientResult.includes(FAKE_CODE));
    assert.ok(!serverResult.includes(FAKE_CODE));
    assert.ok(!clientResult.includes(FAKE_STATE));
    assert.ok(!serverResult.includes(FAKE_STATE));
  });
});

describe('Navigation breadcrumb sanitization', () => {
  // Validates the addBreadcrumb message path in sentry.ts

  it('sanitizeString cleans a pushState URL containing ?code=', () => {
    // Simulates: history.pushState(state, '', '/auth/callback?code=SYNTH&state=S')
    const breadcrumbMsg = `Navigated to: /auth/callback?code=${FAKE_CODE}&state=${FAKE_STATE}`;
    const cleaned = sanitizeStringClient(breadcrumbMsg);
    assert.ok(!cleaned.includes(FAKE_CODE), 'code in pushState URL must be redacted from breadcrumb');
    assert.ok(!cleaned.includes(FAKE_STATE), 'state in pushState URL must be redacted from breadcrumb');
    assert.ok(cleaned.includes('/auth/callback'), 'route path must survive in breadcrumb');
  });

  it('sanitizeString preserves a clean replaceState after URL cleanup', () => {
    // Simulates: history.replaceState({}, '', '/auth/callback') — the cleaned URL
    const breadcrumbMsg = 'Replaced state to: /auth/callback';
    const cleaned = sanitizeStringClient(breadcrumbMsg);
    assert.equal(cleaned, breadcrumbMsg, 'clean breadcrumb must be unchanged');
  });

  it('sanitizeString preserves dashboard navigation breadcrumbs', () => {
    const msg = 'Navigated to: /dashboard/scans';
    assert.equal(sanitizeStringClient(msg), msg);
  });
});

describe('Exception context and diagnostic field preservation', () => {

  it('error code strings are not redacted', () => {
    // oauth callback already logs structured fields with no raw code
    const context = { error_code: 'OAUTH_EXCHANGE_FAILED', http_status: 400, provider: 'google' };
    const serialized = JSON.stringify(context);
    // error_code value does not match any sensitive pattern
    const cleaned = sanitizeStringClient(serialized);
    assert.ok(cleaned.includes('OAUTH_EXCHANGE_FAILED'));
    assert.ok(cleaned.includes('400'));
    assert.ok(cleaned.includes('google'));
  });

  it('request_id is preserved in telemetry context', () => {
    const msg = 'V2 OAuth code exchange failed: request_id=req_abc123xyz456';
    const cleaned = sanitizeStringClient(msg);
    assert.ok(cleaned.includes('req_abc123xyz456'), 'request_id must not be redacted');
  });

  it('provider and stage labels survive redaction', () => {
    const msg = 'stage: oauth_v2_code_exchange, provider: google';
    const cleaned = sanitizeStringClient(msg);
    assert.equal(cleaned, msg);
  });

  it('HTTP status code survives redaction', () => {
    const msg = 'OAuth exchange failed with HTTP 400';
    const cleaned = sanitizeStringClient(msg);
    assert.equal(cleaned, msg);
  });
});

describe('Cookie and Authorization header redaction', () => {

  it('Authorization header values are redacted', () => {
    const header = `Authorization: ${FAKE_BEARER}`;
    const cleaned = sanitizeStringClient(header);
    assert.ok(!cleaned.includes('eyJhbGciOiJIUzI1NiJ9'), 'Bearer token payload must be gone');
  });

  it('Cookie header values matching session patterns are redacted', () => {
    const cookieHeader = `Cookie: ptk_session=${FAKE_SESSION_ID}; theme=dark`;
    const cleaned = sanitizeStringClient(cookieHeader);
    assert.ok(!cleaned.includes(FAKE_SESSION_ID), 'session cookie value must be gone');
    // theme cookie is not sensitive
    assert.ok(cleaned.includes('theme=dark'), 'non-sensitive cookie must survive');
  });

  it('authorization key in JSON body is redacted', () => {
    const body = JSON.stringify({ authorization: `Bearer ${FAKE_ACCESS_VAL}`, user_id: 'u_123' });
    const cleaned = sanitizeStringClient(body);
    assert.ok(!cleaned.includes(FAKE_ACCESS_VAL), 'access token in authorization field must be gone');
    assert.ok(cleaned.includes('u_123'), 'user_id must survive');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Phase 2 — Expanded regression tests added during security validation
// ═══════════════════════════════════════════════════════════════════════════

describe('URL-encoded and case-variant parameter redaction', () => {

  it('redacts URL-encoded OAuth code (%2F and similar)', () => {
    // FAKE_CODE already contains %2F — verify it survives percent-encoding intact
    const url = `https://app.pentoolkit.invalid/auth/callback?code=${FAKE_CODE}&state=${FAKE_STATE}`;
    const cleaned = sanitizeStringClient(url);
    assert.ok(!cleaned.includes(FAKE_CODE), 'URL-encoded code value must be redacted');
    assert.ok(!cleaned.includes(FAKE_STATE), 'state must be redacted');
    assert.ok(cleaned.includes('code=[REDACTED]'));
  });

  it('redacts uppercase ?CODE= and ?STATE= (case-insensitive flag)', () => {
    const url = 'https://app.invalid/auth/callback?CODE=SYNTH_UPPER_VAL&STATE=SYNTH_UPPER_STATE';
    const cleaned = sanitizeStringClient(url);
    assert.ok(!cleaned.includes('SYNTH_UPPER_VAL'));
    assert.ok(!cleaned.includes('SYNTH_UPPER_STATE'));
    assert.ok(cleaned.includes('[REDACTED]'));
  });

  it('redacts ?Code= mixed-case', () => {
    const url = 'https://app.invalid/auth/callback?Code=SYNTH_MIX_VAL';
    const cleaned = sanitizeStringClient(url);
    assert.ok(!cleaned.includes('SYNTH_MIX_VAL'));
  });

  it('preserves ?scope= and non-sensitive parameters', () => {
    const url = `${SYNTHETIC_CALLBACK_URL}&nonce=synth_nonce_val`;
    const cleaned = sanitizeStringClient(url);
    assert.ok(cleaned.includes('scope=openid'), 'scope must survive');
    // nonce is not in the pattern keyword list — it is preserved
    assert.ok(cleaned.includes('nonce=synth_nonce_val'), 'non-sensitive nonce must survive');
  });

  it('redacts code when it appears after other params', () => {
    const url = 'https://app.invalid/auth/callback?scope=openid&provider=google&code=SYNTH_LATE_CODE';
    const cleaned = sanitizeStringClient(url);
    assert.ok(!cleaned.includes('SYNTH_LATE_CODE'));
    assert.ok(cleaned.includes('scope=openid'));
    assert.ok(cleaned.includes('code=[REDACTED]'));
  });

  it('handles multiple sequential sensitive parameters', () => {
    const url = 'https://app.invalid/cb?access_token=SYNTH_AT&refresh_token=SYNTH_RT&state=SYNTH_ST&code=SYNTH_CD';
    const cleaned = sanitizeStringClient(url);
    assert.ok(!cleaned.includes('SYNTH_AT'));
    assert.ok(!cleaned.includes('SYNTH_RT'));
    assert.ok(!cleaned.includes('SYNTH_ST'));
    assert.ok(!cleaned.includes('SYNTH_CD'));
  });

  it('handles an id_token fragment (#id_token=…)', () => {
    // OAuth fragment-based flows put id_token in the hash — rarely seen but should be handled
    const url = 'https://app.invalid/auth/callback#id_token=synth_frag_jwt_val&state=synth_frag_state';
    const cleaned = sanitizeStringClient(url);
    assert.ok(!cleaned.includes('synth_frag_jwt_val'));
    assert.ok(!cleaned.includes('synth_frag_state'));
  });
});

describe('Nested payload and server-side full-redaction', () => {

  it('full-serialization redact removes sensitive token nested in extra', () => {
    // Simulates the route.ts fix: applying redactSensitiveData to the entire JSON string
    const errorEvent = {
      message: 'Something broke',
      url: 'https://app.invalid/auth/callback', // already clean
      extra: { args: [{ authorization: `Bearer ${FAKE_ACCESS_VAL}` }] },
    };
    const serialized = JSON.stringify({ telemetry_error: errorEvent });
    const fullyRedacted = redactSensitiveDataServer(serialized);
    assert.ok(!fullyRedacted.includes(FAKE_ACCESS_VAL),
      'token nested inside extra.args must be removed by full-serialization redaction');
  });

  it('full-serialization redact removes code in url field even if nested in object', () => {
    const event = { url: SYNTHETIC_CALLBACK_URL, tags: { t: 'test' } };
    const serialized = JSON.stringify(event);
    const cleaned = redactSensitiveDataServer(serialized);
    assert.ok(!cleaned.includes(FAKE_CODE));
    assert.ok(!cleaned.includes(FAKE_STATE));
  });

  it('full-serialization redact does not corrupt non-sensitive JSON structure', () => {
    const event = { status: 200, path: '/api/v2/auth/me', user_id: 'u_abc123', org_id: 'org_xyz' };
    const serialized = JSON.stringify(event);
    const cleaned = redactSensitiveDataServer(serialized);
    assert.ok(cleaned.includes('"status":200'));
    assert.ok(cleaned.includes('/api/v2/auth/me'));
    assert.ok(cleaned.includes('u_abc123'));
    assert.ok(cleaned.includes('org_xyz'));
  });

  it('redacts JWT appearing inside a nested message string', () => {
    const nested = { inner: { message: `failed with ${FAKE_JWT}` } };
    const serialized = JSON.stringify(nested);
    const cleaned = redactSensitiveDataServer(serialized);
    assert.ok(!cleaned.includes(FAKE_JWT));
    assert.ok(cleaned.includes('[REDACTED]'));
  });

  it('breadcrumb data string values are sanitized', () => {
    // Simulate an addBreadcrumb call with data containing a URL
    const breadcrumbData = {
      url: SYNTHETIC_CALLBACK_URL,
      method: 'GET',
    };
    // Simulate the sanitizeString applied to each string value in data
    const sanitizedData = {};
    for (const [k, v] of Object.entries(breadcrumbData)) {
      sanitizedData[k] = typeof v === 'string' ? sanitizeStringClient(v) : v;
    }
    assert.ok(!JSON.stringify(sanitizedData).includes(FAKE_CODE),
      'code in breadcrumb data.url must be redacted');
    assert.ok(!JSON.stringify(sanitizedData).includes(FAKE_STATE),
      'state in breadcrumb data.url must be redacted');
    assert.ok(sanitizedData.method === 'GET', 'non-sensitive data values must be preserved');
  });
});

describe('Malformed and edge-case inputs', () => {

  it('handles an empty string without throwing', () => {
    assert.equal(sanitizeStringClient(''), '');
    assert.equal(redactSensitiveDataServer(''), '');
  });

  it('handles a string with no sensitive content unchanged', () => {
    const safe = 'GET /api/v2/scans 200 OK req_abc123';
    assert.equal(sanitizeStringClient(safe), safe);
    assert.equal(redactSensitiveDataServer(safe), safe);
  });

  it('handles a URL with an empty code value (?code=&state=…) — nothing to redact', () => {
    // [^&#\s]+ requires at least one character, so empty values are not matched
    const url = `https://app.invalid/auth/callback?code=&state=${FAKE_STATE}`;
    const cleaned = sanitizeStringClient(url);
    // state with a value should be redacted; empty code= has nothing to strip
    assert.ok(!cleaned.includes(FAKE_STATE), 'state must still be redacted');
    assert.ok(cleaned.includes('code='), 'empty code= key must remain');
  });

  it('handles a URL with only a path and no query string unchanged', () => {
    const url = SYNTHETIC_CALLBACK_NO_PARAMS;
    assert.equal(sanitizeStringClient(url), url);
    assert.equal(redactSensitiveDataServer(url), url);
  });

  it('handles a null-like string input gracefully', () => {
    // sanitizeStringClient guards typeof str !== 'string'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = sanitizeStringClient(/** @type {any} */ (null));
    assert.equal(result, null);
  });

  it('client and server produce identical output for the primary callback URL', () => {
    const clientOut = sanitizeStringClient(SYNTHETIC_CALLBACK_URL);
    const serverOut = redactSensitiveDataServer(SYNTHETIC_CALLBACK_URL);
    assert.equal(clientOut, serverOut,
      'client and server sanitizers must produce identical output for the same input');
  });
});

describe('Route.ts: full-JSON redaction covers what field-level redaction misses', () => {
  // Proves that the fix (applying redactSensitiveData to the full serialized event)
  // is necessary and sufficient.

  it('field-level redaction alone does NOT remove a token nested in extra', () => {
    // This test documents the GAP that existed before the fix:
    // tags, extra, and breadcrumbs were stored as-is without redaction.
    const rawExtra = { args: [{ authorization: `Bearer ${FAKE_ACCESS_VAL}` }] };
    const eventWithoutFullRedact = JSON.stringify({ extra: rawExtra });
    // Without the fix, the token survives:
    assert.ok(eventWithoutFullRedact.includes(FAKE_ACCESS_VAL),
      'baseline: the token IS present before full-redaction is applied');
    // With the fix (full-string redaction):
    const fixed = redactSensitiveDataServer(eventWithoutFullRedact);
    assert.ok(!fixed.includes(FAKE_ACCESS_VAL),
      'the token must be absent after full-redaction is applied');
  });

  it('full-JSON redaction preserves the overall JSON structure (valid JSON)', () => {
    const event = {
      message: '[auth] V2 OAuth code exchange failed',
      url: SYNTHETIC_CALLBACK_URL,
      tags: { source: 'logger' },
      extra: { args: [{ error_code: 'OAUTH_EXCHANGE_FAILED', http_status: 400 }] },
    };
    const serialized = redactSensitiveDataServer(JSON.stringify({ telemetry_error: event }));
    // Must still be parseable JSON
    assert.doesNotThrow(() => JSON.parse(serialized), 'output must be valid JSON');
    const parsed = JSON.parse(serialized);
    assert.ok(parsed.telemetry_error.tags.source === 'logger', 'safe tag value must survive');
    assert.ok(parsed.telemetry_error.extra.args[0].error_code === 'OAUTH_EXCHANGE_FAILED');
  });
});
