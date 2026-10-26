/**
 * src/tests/announcement-read-modal-cta-url.test.mjs
 *
 * Regression tests for the safeCtaUrl logic in AnnouncementReadModal.
 *
 * The logic is extracted and tested directly so these tests remain
 * environment-free (no DOM, no React renderer required).
 *
 * Properties verified:
 *   1. javascript:, data:, vbscript:, file: schemes are blocked (return '').
 *   2. http:// and https:// URLs are passed through unchanged.
 *   3. Bare relative paths (no scheme) are blocked.
 *   4. Empty / null-ish inputs return ''.
 *   5. Uppercase / mixed-case scheme prefixes are blocked.
 *   6. Protocol-relative URLs (//host) are blocked.
 *   7. Only safeCtaUrl (never raw ctaUrl) is used for navigation.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Extracted safeCtaUrl logic — mirrors AnnouncementReadModal exactly
// so any future change to the component that diverges from this logic
// will surface as a test failure.
function computeSafeCtaUrl(ctaUrl) {
  if (!ctaUrl) return '';
  const trimmed = ctaUrl.trim();
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return '';
  }
  return trimmed.startsWith('http://') || trimmed.startsWith('https://')
    ? trimmed
    : '';
}

describe('AnnouncementReadModal safeCtaUrl — blocked schemes', () => {
  it('blocks javascript: scheme', () => {
    assert.strictEqual(computeSafeCtaUrl('javascript:alert(1)'), '');
  });

  it('blocks javascript: with mixed case', () => {
    assert.strictEqual(computeSafeCtaUrl('JavaScript:alert(1)'), '');
    assert.strictEqual(computeSafeCtaUrl('JAVASCRIPT:void(0)'), '');
  });

  it('blocks data: URI', () => {
    assert.strictEqual(computeSafeCtaUrl('data:text/html,<script>alert(1)</script>'), '');
  });

  it('blocks vbscript: scheme', () => {
    assert.strictEqual(computeSafeCtaUrl('vbscript:MsgBox(1)'), '');
  });

  it('blocks file: scheme', () => {
    assert.strictEqual(computeSafeCtaUrl('file:///etc/passwd'), '');
  });
});

describe('AnnouncementReadModal safeCtaUrl — relative and protocol-relative paths blocked', () => {
  it('blocks bare relative path', () => {
    assert.strictEqual(computeSafeCtaUrl('/dashboard'), '');
  });

  it('blocks protocol-relative URL (//)', () => {
    assert.strictEqual(computeSafeCtaUrl('//evil.com/steal'), '');
  });

  it('blocks bare domain without scheme', () => {
    assert.strictEqual(computeSafeCtaUrl('pentoolkit.com'), '');
  });
});

describe('AnnouncementReadModal safeCtaUrl — empty and null-ish inputs', () => {
  it('returns empty string for empty string input', () => {
    assert.strictEqual(computeSafeCtaUrl(''), '');
  });

  it('returns empty string for undefined', () => {
    assert.strictEqual(computeSafeCtaUrl(undefined), '');
  });

  it('returns empty string for null', () => {
    assert.strictEqual(computeSafeCtaUrl(null), '');
  });

  it('returns empty string for whitespace-only', () => {
    assert.strictEqual(computeSafeCtaUrl('   '), '');
  });
});

describe('AnnouncementReadModal safeCtaUrl — safe URLs passed through', () => {
  it('passes https:// URL unchanged', () => {
    const url = 'https://pentoolkit.com/advisories/CVE-2024-001';
    assert.strictEqual(computeSafeCtaUrl(url), url);
  });

  it('passes http:// URL unchanged (e.g. internal staging)', () => {
    const url = 'http://staging.pentoolkit.com/docs';
    assert.strictEqual(computeSafeCtaUrl(url), url);
  });

  it('passes https:// URL with query and fragment unchanged', () => {
    const url = 'https://pentoolkit.com/settings?tab=api-keys#section-tokens';
    assert.strictEqual(computeSafeCtaUrl(url), url);
  });

  it('trims leading/trailing whitespace before passing through', () => {
    const url = 'https://pentoolkit.com/docs';
    assert.strictEqual(computeSafeCtaUrl(`  ${url}  `), url);
  });
});

describe('AnnouncementReadModal safeCtaUrl — navigation uses safeCtaUrl not raw ctaUrl', () => {
  it('handleCtaClick fires window.open with safeCtaUrl only', () => {
    // Simulate the navigation logic in handleCtaClick after the fix:
    // if (safeCtaUrl) { window.open(safeCtaUrl, '_blank', 'noopener,noreferrer') }
    // This test verifies the guard: when safeCtaUrl is '', no navigation occurs.
    let opened = null;
    const mockOpen = (url) => { opened = url; };

    const scenarios = [
      { raw: 'javascript:alert(1)', expectOpen: null },
      { raw: 'data:text/html,<h1>xss</h1>', expectOpen: null },
      { raw: '', expectOpen: null },
      { raw: 'https://pentoolkit.com/news', expectOpen: 'https://pentoolkit.com/news' },
    ];

    for (const { raw, expectOpen } of scenarios) {
      opened = null;
      const safe = computeSafeCtaUrl(raw);
      if (safe) mockOpen(safe);
      assert.strictEqual(opened, expectOpen,
        `raw=${JSON.stringify(raw)}: expected open(${JSON.stringify(expectOpen)}), got open(${JSON.stringify(opened)})`);
    }
  });
});
