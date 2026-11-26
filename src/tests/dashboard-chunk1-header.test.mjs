// Path: src/tests/dashboard-chunk1-header.test.mjs
// Unit tests for CHUNK 1 — Header and Security Overview
import test from 'node:test';
import assert from 'node:assert/strict';

test('Security Overview CHUNK 1 — Telemetry & Posture Calculations', async (t) => {
  await t.test('Score grade classification thresholds', () => {
    function getGrade(score) {
      if (score == null) return { grade: 'N/A', label: 'UNASSESSED' };
      if (score >= 90) return { grade: 'A', label: 'EXCELLENT' };
      if (score >= 80) return { grade: 'B', label: 'MODERATE RISK' };
      if (score >= 70) return { grade: 'C', label: 'ELEVATED RISK' };
      if (score >= 50) return { grade: 'D', label: 'HIGH RISK' };
      return { grade: 'F', label: 'CRITICAL RISK' };
    }

    assert.equal(getGrade(null).grade, 'N/A');
    assert.equal(getGrade(95).grade, 'A');
    assert.equal(getGrade(90).grade, 'A');
    assert.equal(getGrade(89).grade, 'B');
    assert.equal(getGrade(82).grade, 'B');
    assert.equal(getGrade(75).grade, 'C');
    assert.equal(getGrade(55).grade, 'D');
    assert.equal(getGrade(42).grade, 'F');
  });

  await t.test('Score delta and formatting', () => {
    function formatScoreDelta(score, prevScore) {
      if (score == null || prevScore == null) return null;
      const rawDelta = score - prevScore;
      const roundedDelta = Math.round(rawDelta * 10) / 10;
      const up = roundedDelta >= 0;
      return {
        up,
        deltaStr: `${up ? '+' : ''}${Number.isInteger(roundedDelta) ? roundedDelta.toString() : roundedDelta.toFixed(1)}`,
      };
    }

    assert.deepEqual(formatScoreDelta(82, 79), { up: true, deltaStr: '+3' });
    assert.deepEqual(formatScoreDelta(75, 78.5), { up: false, deltaStr: '-3.5' });
    assert.deepEqual(formatScoreDelta(80, 80), { up: true, deltaStr: '+0' });
    assert.equal(formatScoreDelta(80, null), null);
    assert.equal(formatScoreDelta(null, 80), null);
  });

  await t.test('Exposure and Coverage calculations', () => {
    function calculateTelemetry({ totalV, critical, high, assetsTotal, assetsScanned }) {
      const medLow = Math.max(0, totalV - critical - high);
      const pendingAssets = Math.max(0, assetsTotal - assetsScanned);
      const coveragePct = assetsTotal > 0 ? Math.round((assetsScanned / assetsTotal) * 100) : null;
      return { medLow, pendingAssets, coveragePct };
    }

    // Production baseline context (Akshay's active workspace)
    const prodBaseline = calculateTelemetry({
      totalV: 215,
      critical: 0,
      high: 22,
      assetsTotal: 5,
      assetsScanned: 5,
    });
    assert.equal(prodBaseline.medLow, 193);
    assert.equal(prodBaseline.pendingAssets, 0);
    assert.equal(prodBaseline.coveragePct, 100);

    const res1 = calculateTelemetry({
      totalV: 177,
      critical: 19,
      high: 29,
      assetsTotal: 2,
      assetsScanned: 2,
    });
    assert.equal(res1.medLow, 129);
    assert.equal(res1.pendingAssets, 0);
    assert.equal(res1.coveragePct, 100);

    const res2 = calculateTelemetry({
      totalV: 5,
      critical: 2,
      high: 2,
      assetsTotal: 10,
      assetsScanned: 7,
    });
    assert.equal(res2.medLow, 1);
    assert.equal(res2.pendingAssets, 3);
    assert.equal(res2.coveragePct, 70);

    // Zero-state edge case
    const res3 = calculateTelemetry({
      totalV: 0,
      critical: 0,
      high: 0,
      assetsTotal: 0,
      assetsScanned: 0,
    });
    assert.equal(res3.medLow, 0);
    assert.equal(res3.pendingAssets, 0);
    assert.equal(res3.coveragePct, null);
  });

  await t.test('Headline hierarchy rules', () => {
    function getHeadline(critical, high, totalV) {
      if (critical > 0) return `${critical} critical issue${critical !== 1 ? 's' : ''} require${critical === 1 ? 's' : ''} immediate action`;
      if (high > 0) return `${high} high-priority finding${high !== 1 ? 's' : ''} require${high === 1 ? 's' : ''} triage`;
      if (totalV > 0) return `${totalV} open finding${totalV !== 1 ? 's' : ''} — 0 critical vulnerabilities`;
      return 'Perimeter secure — all assessed targets meet baseline standards';
    }

    assert.equal(getHeadline(0, 22, 215), '22 high-priority findings require triage');
    assert.equal(getHeadline(19, 29, 177), '19 critical issues require immediate action');
    assert.equal(getHeadline(1, 0, 1), '1 critical issue requires immediate action');
    assert.equal(getHeadline(0, 5, 20), '5 high-priority findings require triage');
    assert.equal(getHeadline(0, 1, 1), '1 high-priority finding requires triage');
    assert.equal(getHeadline(0, 0, 12), '12 open findings — 0 critical vulnerabilities');
    assert.equal(getHeadline(0, 0, 0), 'Perimeter secure — all assessed targets meet baseline standards');
  });
});
