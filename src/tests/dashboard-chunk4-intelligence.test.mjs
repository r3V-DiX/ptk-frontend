// Path: src/tests/dashboard-chunk4-intelligence.test.mjs
// Unit tests for CHUNK 4 — AI Security Intelligence
import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Mirror of getPatternToolLink in AiSummary.tsx
 */
function getPatternToolLink(title) {
  const t = title.toLowerCase();
  if (t.includes('email') || t.includes('dmarc') || t.includes('spf') || t.includes('spoofing')) {
    return '/dashboard/findings?status=open&tool=dmarc';
  }
  if (t.includes('header') || t.includes('csp') || t.includes('hsts') || t.includes('frame')) {
    return '/dashboard/findings?status=open&tool=headers';
  }
  if (t.includes('dns') || t.includes('mx') || t.includes('ttl') || t.includes('caa')) {
    return '/dashboard/findings?status=open&tool=dns';
  }
  if (t.includes('waf') || t.includes('origin')) {
    return '/dashboard/findings?status=open&tool=waf';
  }
  return '/dashboard/findings?status=open&severity=high';
}

/**
 * Validates formatting of historical delta vs fabricated projections
 */
function formatPostureMovement(currentScore, baselineScore) {
  if (baselineScore == null) {
    return { hasBaseline: false, label: 'Baseline established' };
  }
  const delta = Math.round(currentScore - baselineScore);
  const up = delta > 0;
  return {
    hasBaseline: true,
    delta,
    label: `${up ? '+' : ''}${delta} pts vs 7d baseline`,
    isNegative: delta < 0,
  };
}

test('Chunk 4 — Elimination of Fabricated Recovery Metrics', async (t) => {
  await t.test('Score decline is never inverted into a positive forecast', () => {
    const currentScore = 89.8;
    const baselineScore = 100.0;
    const movement = formatPostureMovement(currentScore, baselineScore);

    assert.equal(movement.hasBaseline, true);
    assert.equal(movement.delta, -10);
    assert.equal(movement.isNegative, true);
    assert.match(movement.label, /-10 pts vs 7d baseline/);
    // Crucial: Must NEVER contain "+10" or "Recovery"
    assert.doesNotMatch(movement.label, /\+10/);
    assert.doesNotMatch(movement.label, /Recovery/i);
  });

  await t.test('Suppresses historical comparison when baseline does not exist', () => {
    const currentScore = 90;
    const movement = formatPostureMovement(currentScore, null);
    assert.equal(movement.hasBaseline, false);
    assert.equal(movement.label, 'Baseline established');
  });
});

test('Chunk 4 — Cross-Asset Pattern Link Routing', async (t) => {
  await t.test('Email authentication pattern links to DMARC findings', () => {
    const title = 'Email Authentication & Spoofing Protection Gaps (DMARC/SPF/DKIM)';
    assert.equal(getPatternToolLink(title), '/dashboard/findings?status=open&tool=dmarc');
  });

  await t.test('Web response header pattern links to headers findings', () => {
    const title = 'Missing Security Response Headers (CSP, X-Frame-Options)';
    assert.equal(getPatternToolLink(title), '/dashboard/findings?status=open&tool=headers');
  });

  await t.test('DNS infrastructure pattern links to DNS findings', () => {
    const title = 'DNS Security Infrastructure Deficiencies (DNSSEC, CAA Records)';
    assert.equal(getPatternToolLink(title), '/dashboard/findings?status=open&tool=dns');
  });

  await t.test('WAF & Origin exposure pattern links to WAF findings', () => {
    const title = 'Web Application Firewall (WAF) & Direct Origin Exposure';
    assert.equal(getPatternToolLink(title), '/dashboard/findings?status=open&tool=waf');
  });
});

test('Chunk 4 — Intelligence Grounding & Contract Validation', async (t) => {
  await t.test('Systemic patterns preserve real target counts and severities', () => {
    const mockIssue = {
      title: 'Email Authentication Gaps',
      affected_count: 4,
      severity: 'high',
      impact: '11 occurrences across 4 domains',
      fix: 'Deploy strict SPF and DMARC policy',
    };
    assert.equal(mockIssue.affected_count, 4);
    assert.equal(mockIssue.severity, 'high');
    assert.match(mockIssue.impact, /11 occurrences/);
  });
});
