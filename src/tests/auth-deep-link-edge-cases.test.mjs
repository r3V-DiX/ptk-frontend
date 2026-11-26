import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Import pure logic matching isSafeRelativeRedirect
function isSafeRelativeRedirect(redirect) {
  if (!redirect || typeof redirect !== 'string') return false;
  const trimmed = redirect.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return false;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || /[\r\n\t]/.test(trimmed)) {
    return false;
  }
  return true;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeAndValidateEmail(raw) {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;

  const atIndex = cleaned.indexOf('@');
  if (atIndex > 0) {
    const localPart = cleaned.slice(0, atIndex).replace(/\s+/g, '+');
    const domainPart = cleaned.slice(atIndex);
    cleaned = `${localPart}${domainPart}`;
  }

  if (!EMAIL_REGEX.test(cleaned)) {
    return null;
  }
  return cleaned;
}

describe('Auth Deep Link Edge Cases & Open Redirect Hardening', () => {
  describe('isSafeRelativeRedirect', () => {
    it('allows valid internal dashboard relative paths', () => {
      assert.equal(isSafeRelativeRedirect('/dashboard/scans/s-123'), true);
      assert.equal(isSafeRelativeRedirect('/dashboard/scans?tab=findings&org_id=org-1'), true);
      assert.equal(isSafeRelativeRedirect('/login'), true);
    });

    it('rejects external protocol URLs', () => {
      assert.equal(isSafeRelativeRedirect('https://evil.com'), false);
      assert.equal(isSafeRelativeRedirect('http://evil.com/login'), false);
      assert.equal(isSafeRelativeRedirect('javascript:alert(1)'), false);
      assert.equal(isSafeRelativeRedirect('data:text/html,<script>alert(1)</script>'), false);
    });

    it('rejects protocol-relative and backslash bypass attempts', () => {
      assert.equal(isSafeRelativeRedirect('//evil.com'), false);
      assert.equal(isSafeRelativeRedirect('//evil.com/dashboard'), false);
      assert.equal(isSafeRelativeRedirect('/\\evil.com'), false);
    });

    it('rejects null, empty, and non-string inputs', () => {
      assert.equal(isSafeRelativeRedirect(null), false);
      assert.equal(isSafeRelativeRedirect(undefined), false);
      assert.equal(isSafeRelativeRedirect(''), false);
      assert.equal(isSafeRelativeRedirect('   '), false);
    });

    it('rejects CRLF injection attempts', () => {
      assert.equal(isSafeRelativeRedirect('/dashboard\r\nSet-Cookie: evil=1'), false);
      assert.equal(isSafeRelativeRedirect('/dashboard\nLocation: evil.com'), false);
    });
  });

  describe('sanitizeAndValidateEmail', () => {
    it('validates standard email addresses', () => {
      assert.equal(sanitizeAndValidateEmail('alice@company.com'), 'alice@company.com');
      assert.equal(sanitizeAndValidateEmail('  bob.smith@sub.domain.org  '), 'bob.smith@sub.domain.org');
    });

    it('recovers plus-addressing where mail client decoded + as space', () => {
      assert.equal(sanitizeAndValidateEmail('alice security@company.com'), 'alice+security@company.com');
      assert.equal(sanitizeAndValidateEmail('bob alert test@domain.com'), 'bob+alert+test@domain.com');
    });

    it('rejects malformed or non-email values', () => {
      assert.equal(sanitizeAndValidateEmail('not-an-email'), null);
      assert.equal(sanitizeAndValidateEmail('plainaddress'), null);
      assert.equal(sanitizeAndValidateEmail('@missinglocal.com'), null);
      assert.equal(sanitizeAndValidateEmail('missingat.com'), null);
      assert.equal(sanitizeAndValidateEmail(''), null);
      assert.equal(sanitizeAndValidateEmail(null), null);
    });
  });
});
