import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { parseApiError } from './compiled/api/parseApiError.js';

// Pure JS mirrors of Threat Studio F1/F1b helpers (matching repo's src/tests/*.test.mjs pattern)
const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

function canCreate(orgRole, isAdmin) {
  if (isAdmin) return true;
  return String(orgRole || '').trim().toLowerCase() !== 'viewer';
}
function canLinkTarget(orgRole, isAdmin) {
  return canCreate(orgRole, isAdmin);
}
function canVerify(orgRole, isAdmin, isOwner) {
  if (isAdmin || isOwner) return true;
  const role = String(orgRole || '').trim().toLowerCase();
  return role === 'owner' || role === 'admin';
}
function canPublish(orgRole, isAdmin, isOwner) {
  return canVerify(orgRole, isAdmin, isOwner);
}
function countOpenAssumptions(assumptions) {
  if (!Array.isArray(assumptions)) return 0;
  return assumptions.filter((a) => !a?.status || a.status === 'open' || a.status === 'pending').length;
}
function guessImportFormat(rawText) {
  const trimmed = rawText.trim();
  if (!trimmed) return 'openapi';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object') {
      if ('openapi' in parsed || 'swagger' in parsed || 'paths' in parsed) return 'openapi';
      if ('otmVersion' in parsed || ('components' in parsed && 'dataflows' in parsed)) return 'otm';
      if ('summary' in parsed && 'detail' in parsed) return 'threat_dragon';
    }
  } catch {
    // ignore
  }
  return 'openapi';
}
function validateImportPayload(rawText) {
  const byteLength = new TextEncoder().encode(rawText).length;
  if (byteLength > MAX_IMPORT_BYTES) return { valid: false, error: 'File exceeds the 10 MB size limit.' };
  if (!rawText.trim()) return { valid: false, error: 'Please select a file or paste JSON/OpenAPI content.' };
  try {
    return { valid: true, parsed: JSON.parse(rawText) };
  } catch {
    return { valid: false, error: 'Invalid JSON. Please provide valid JSON content.' };
  }
}

describe('Threat Studio F1b: Role Gating, Assumptions, and Import Helpers', () => {
  it('enforces role gating for viewer, member, admin, owner', () => {
    assert.equal(canCreate('viewer', false), false);
    assert.equal(canLinkTarget('viewer', false), false);
    assert.equal(canVerify('viewer', false, false), false);
    assert.equal(canPublish('viewer', false, false), false);

    assert.equal(canCreate('member', false), true);
    assert.equal(canLinkTarget('member', false), true);
    assert.equal(canVerify('member', false, false), false);
    assert.equal(canPublish('member', false, false), false);

    assert.equal(canCreate('admin', false), true);
    assert.equal(canVerify('admin', false, false), true);
    assert.equal(canPublish('owner', false, false), true);
    assert.equal(canCreate('viewer', true), true);
  });

  it('counts open assumptions accurately', () => {
    assert.equal(countOpenAssumptions([]), 0);
    assert.equal(countOpenAssumptions([{ status: 'confirmed' }, { status: 'open' }, { status: 'pending' }]), 2);
  });

  it('guesses import format and validates 10 MB / JSON limits', () => {
    assert.equal(guessImportFormat('{"openapi":"3.0.0","paths":{}}'), 'openapi');
    assert.equal(guessImportFormat('{"otmVersion":"0.2.0","components":[],"dataflows":[]}'), 'otm');
    assert.equal(guessImportFormat('{"summary":{},"detail":{}}'), 'threat_dragon');
    assert.equal(validateImportPayload('{bad').valid, false);
    assert.equal(validateImportPayload('{"openapi":"3.0.0"}').valid, true);
    assert.equal(validateImportPayload('x'.repeat(MAX_IMPORT_BYTES + 1)).valid, false);
  });

  it('parses ptkClient 422 NO_COMPLETED_SCAN rejection accurately', () => {
    const ptkErr = {
      code: 'API_ERROR',
      error: {
        code: 'API_ERROR',
        detail: {
          code: 'NO_COMPLETED_SCAN',
          location: '$.target_id',
          message: 'Run a scan on this target first',
        },
        status_code: 422,
      },
    };
    const parsed = parseApiError(ptkErr);
    assert.equal(parsed.code, 'NO_COMPLETED_SCAN');
    assert.equal(parsed.message, 'Run a scan on this target first');
    assert.equal(parsed.location, '$.target_id');
  });

  it('parses FastAPI raw 422 detail object and envelope errors', () => {
    const rawFastApiErr = {
      response: {
        status: 422,
        data: {
          detail: {
            code: 'NO_DISCOVERY_DATA',
            location: '$.target_id',
            message: 'No discovery data found',
          },
        },
      },
    };
    const parsed = parseApiError(rawFastApiErr);
    assert.equal(parsed.code, 'NO_DISCOVERY_DATA');
    assert.equal(parsed.message, 'No discovery data found');
    assert.equal(parsed.location, '$.target_id');
  });

  it('parses 413, 429 with Retry-After, and timeout errors', () => {
    const p413 = parseApiError({ error: { status_code: 413 } });
    assert.equal(p413.code, 'PAYLOAD_TOO_LARGE');

    const p429 = parseApiError({
      response: { status: 429, headers: { 'retry-after': '30' } },
    });
    assert.equal(p429.code, 'RATE_LIMITED');
    assert.equal(p429.retryAfter, 30);

    const pTimeout = parseApiError({ error: { code: 'TIMEOUT_ERROR' } });
    assert.equal(pTimeout.code, 'TIMEOUT_ERROR');
  });
});
