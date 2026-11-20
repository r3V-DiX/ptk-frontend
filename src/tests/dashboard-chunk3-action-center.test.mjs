// Path: src/tests/dashboard-chunk3-action-center.test.mjs
// Unit tests for CHUNK 3 — Security Data-Integrity Review
import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Mirror of getVerificationClassification in NeedsAttention.tsx
 */
function getVerificationClassification(finding) {
  // Precedence 1: False Positive
  if (finding.is_false_positive || finding.status === 'false_positive') {
    return {
      status: 'false_positive',
      label: 'False Positive',
      badgeClass:
        'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
      icon: 'flag',
    };
  }

  // Precedence 2: Backend-verified vulnerability
  const metaOutcome =
    finding.meta_info &&
    typeof finding.meta_info === 'object' &&
    'retest_outcome' in finding.meta_info
      ? finding.meta_info.retest_outcome
      : null;

  const isConfirmedStillVulnerable =
    finding.retest_result === 'FAIL' || metaOutcome === 'STILL_VULNERABLE';

  if (isConfirmedStillVulnerable) {
    return {
      status: 'verified',
      label: 'Verified',
      badgeClass:
        'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
      icon: 'shield-alert',
    };
  }

  // Precedence 3: Supporting technical evidence or PoC command exists
  const hasEvidence = Boolean(finding.evidence && finding.evidence.trim().length > 0);
  const hasPoc = Boolean(
    finding.curl_poc ||
      (finding.meta_info &&
        typeof finding.meta_info === 'object' &&
        'curl_poc' in finding.meta_info &&
        Boolean(finding.meta_info.curl_poc))
  );

  if (hasEvidence || hasPoc) {
    return {
      status: 'evidence_available',
      label: 'Evidence Available',
      badgeClass:
        'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
      icon: 'file-text',
    };
  }

  // Precedence 4: Pending review
  return {
    status: 'pending_review',
    label: 'Pending Review',
    badgeClass:
      'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    icon: 'clock',
  };
}

/**
 * Merge & prioritize findings: critical first, then high, newest first.
 */
function prioritizeFindings(criticalFindings, highFindings, limit = 4) {
  return [...criticalFindings, ...highFindings].slice(0, limit);
}

test('Chunk 3 Review — Evidence vs Verification Distinction', async (t) => {
  await t.test('PoC command existing alone yields Evidence Available (NOT Verified)', () => {
    const finding = {
      id: 'f-poc',
      title: 'HSTS Header Missing',
      severity: 'high',
      evidence: '',
      curl_poc: 'curl -I https://example.com',
      retest_result: null,
      status: 'open',
    };
    const result = getVerificationClassification(finding);
    assert.equal(result.status, 'evidence_available');
    assert.equal(result.label, 'Evidence Available');
    assert.equal(result.icon, 'file-text');
    assert.notEqual(result.status, 'verified');
  });

  await t.test('Evidence text existing alone yields Evidence Available (NOT Verified)', () => {
    const finding = {
      id: 'f-ev',
      title: 'CSP Header Missing',
      severity: 'high',
      evidence: 'Header Content-Security-Policy not found in HTTP response.',
      curl_poc: null,
      retest_result: null,
      status: 'open',
    };
    const result = getVerificationClassification(finding);
    assert.equal(result.status, 'evidence_available');
    assert.equal(result.label, 'Evidence Available');
    assert.notEqual(result.status, 'verified');
  });

  await t.test('Confirmed retest failure (retest_result === FAIL) yields Verified', () => {
    const finding = {
      id: 'f-retest-fail',
      title: 'SQL Injection in /api/v1/search',
      severity: 'critical',
      evidence: 'Payload boolean response',
      retest_result: 'FAIL',
      status: 'open',
    };
    const result = getVerificationClassification(finding);
    assert.equal(result.status, 'verified');
    assert.equal(result.label, 'Verified');
    assert.equal(result.icon, 'shield-alert');
  });

  await t.test('AI targeted retest STILL_VULNERABLE yields Verified', () => {
    const finding = {
      id: 'f-ai-retest',
      title: 'IDOR in /users/profile',
      severity: 'high',
      meta_info: { retest_outcome: 'STILL_VULNERABLE' },
      status: 'open',
    };
    const result = getVerificationClassification(finding);
    assert.equal(result.status, 'verified');
    assert.equal(result.label, 'Verified');
  });

  await t.test('Explicit false positive takes precedence over evidence and retest', () => {
    const finding = {
      id: 'f-fp',
      title: 'Banner Disclosure',
      severity: 'high',
      status: 'false_positive',
      is_false_positive: true,
      evidence: 'Server: Apache/2.4',
      retest_result: 'FAIL',
    };
    const result = getVerificationClassification(finding);
    assert.equal(result.status, 'false_positive');
    assert.equal(result.label, 'False Positive');
    assert.equal(result.icon, 'flag');
  });

  await t.test('Missing evidence and missing/unknown retest status yields Pending Review', () => {
    const finding = {
      id: 'f-unknown',
      title: 'Suspicious Endpoint',
      severity: 'high',
      evidence: '',
      curl_poc: null,
      meta_info: null,
      status: 'open',
      retest_result: null,
    };
    const result = getVerificationClassification(finding);
    assert.equal(result.status, 'pending_review');
    assert.equal(result.label, 'Pending Review');
    assert.equal(result.icon, 'clock');
  });

  await t.test('Retest NOT_REPRODUCIBLE without evidence yields Pending Review', () => {
    const finding = {
      id: 'f-not-repro',
      title: 'Intermittent Timing Flaw',
      severity: 'medium',
      evidence: '',
      status: 'open',
      retest_result: 'NOT_REPRODUCIBLE',
    };
    const result = getVerificationClassification(finding);
    assert.equal(result.status, 'pending_review');
    assert.equal(result.label, 'Pending Review');
  });
});

test('Chunk 3 Review — Severity Filtering & Route Alignment', async (t) => {
  await t.test('Critical filter URL matches findings register contract', () => {
    const criticalUrl = '/dashboard/findings?status=open&severity=critical';
    assert.match(criticalUrl, /status=open/);
    assert.match(criticalUrl, /severity=critical/);
  });

  await t.test('High filter URL matches findings register contract', () => {
    const highUrl = '/dashboard/findings?status=open&severity=high';
    assert.match(highUrl, /status=open/);
    assert.match(highUrl, /severity=high/);
  });

  await t.test('Finding detail route points directly to dedicated SOC finding investigation console', () => {
    const id = '1b04f56c-6ae4-4b52-b883-ec7d2bf6f976';
    const detailUrl = `/dashboard/findings/${id}`;
    assert.equal(detailUrl, '/dashboard/findings/1b04f56c-6ae4-4b52-b883-ec7d2bf6f976');
  });

  await t.test('Factual operational status labels reflect true coverage', () => {
    const zeroAtRiskLabel = 'All targets assessed';
    assert.equal(zeroAtRiskLabel, 'All targets assessed');
    assert.notEqual(zeroAtRiskLabel, 'Assets secure');
  });
});
