import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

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
});
