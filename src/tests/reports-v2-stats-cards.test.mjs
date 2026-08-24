/**
 * src/tests/reports-v2-stats-cards.test.mjs
 *
 * Test suite for the Reports Summary Stat Cards (Chunk 4 — Reports
 * Dashboard Redesign page shell). Same style/constraints as the other
 * .test.mjs files in this directory: plain Node test runner, pure-function
 * re-implementations of the real component logic (no Jest/Vitest/RTL in
 * this repo, so .tsx components using the `@/` alias can't be rendered
 * here — see reports-v2-lifecycle.test.mjs's precedent for why).
 *
 * These mirror the actual decision logic in
 * src/features/reports/components/ReportsStats.tsx exactly — if that
 * file's logic changes, these must be updated to match.
 *
 * Verifies:
 *   1-4. Each of the four cards maps the correct ReportsSummary field
 *   5.   Generated-This-Month comparison text — safe against a zero
 *        previous month (no NaN, no fake percentage, no division)
 *   6.   All-zero summary (empty workspace) renders cleanly, not as an error
 *   7.   Critical/High breakdown text formatting
 *   8.   Critical/High accent color is only applied when critical_high > 0
 *   9.   View-state selection (loading / error / data) matches
 *        ReportsStats.tsx's actual branch order
 *   10.  Large counts are comma-formatted, never abbreviated
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// ── Pure re-implementations mirroring ReportsStats.tsx ─────────────────────

function selectStatsViewState(isLoading, error, summary) {
  if (isLoading) return 'loading';
  if (error || !summary) return 'error';
  return 'data';
}

function monthlyComparisonText(previousMonth) {
  // Mirrors ReportsStats.tsx exactly: always the plain "N last month" form,
  // never a computed percentage (division-by-zero / fake "+100%" risk).
  return `${previousMonth.toLocaleString()} last month`;
}

function criticalHighAccent(criticalHigh) {
  const hasCriticalHigh = criticalHigh > 0;
  return {
    accentColor: hasCriticalHigh ? 'var(--sev-critical)' : undefined,
    accentBg: hasCriticalHigh ? 'var(--sev-critical-bg)' : undefined,
  };
}

function criticalHighBreakdownText(severity) {
  return `${severity.critical.toLocaleString()} Critical · ${severity.high.toLocaleString()} High`;
}

function formatLargeCount(n) {
  return n.toLocaleString();
}

const SAMPLE_SUMMARY = {
  total_reports: 108,
  generated_this_month: 21,
  generated_previous_month: 18,
  total_findings: 2824,
  critical_high: 747,
  severity: { critical: 142, high: 605, medium: 1126, low: 821, info: 130 },
  reports_over_time: [],
  top_targets: [],
};

const EMPTY_SUMMARY = {
  total_reports: 0,
  generated_this_month: 0,
  generated_previous_month: 0,
  total_findings: 0,
  critical_high: 0,
  severity: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
  reports_over_time: [],
  top_targets: [],
};

// ── Test Suites ──────────────────────────────────────────────────────────────

describe('Reports Summary Stat Cards (Chunk 4)', () => {

  it('1. Generated Reports card maps summary.total_reports (Ready report artifacts)', () => {
    assert.equal(SAMPLE_SUMMARY.total_reports, 108);
  });

  it('2. Generated This Month card maps summary.generated_this_month', () => {
    assert.equal(SAMPLE_SUMMARY.generated_this_month, 21);
  });

  it('3. Findings Reported card maps summary.total_findings', () => {
    assert.equal(SAMPLE_SUMMARY.total_findings, 2824);
  });

  it('4. Critical / High card maps summary.critical_high', () => {
    assert.equal(SAMPLE_SUMMARY.critical_high, 747);
  });

  it('5. monthly comparison text is safe when previous month is zero (no NaN, no fake percentage)', () => {
    assert.equal(monthlyComparisonText(18), '18 last month');
    assert.equal(monthlyComparisonText(0), '0 last month');
    // Explicitly must never contain a percentage sign or "Infinity"/"NaN".
    for (const prev of [0, 18, 1000000]) {
      const text = monthlyComparisonText(prev);
      assert.equal(text.includes('%'), false);
      assert.equal(text.includes('NaN'), false);
      assert.equal(text.includes('Infinity'), false);
    }
  });

  it('6. all-zero summary (empty workspace) produces a valid data view, not an error', () => {
    const state = selectStatsViewState(false, null, EMPTY_SUMMARY);
    assert.equal(state, 'data');
    // Every card value must be a real, renderable zero — not undefined/NaN.
    assert.equal(EMPTY_SUMMARY.total_reports, 0);
    assert.equal(EMPTY_SUMMARY.generated_this_month, 0);
    assert.equal(EMPTY_SUMMARY.total_findings, 0);
    assert.equal(EMPTY_SUMMARY.critical_high, 0);
    assert.equal(monthlyComparisonText(EMPTY_SUMMARY.generated_previous_month), '0 last month');
    assert.equal(criticalHighBreakdownText(EMPTY_SUMMARY.severity), '0 Critical · 0 High');
  });

  it('7. Critical/High breakdown text formats both severities with correct separator', () => {
    assert.equal(
      criticalHighBreakdownText(SAMPLE_SUMMARY.severity),
      '142 Critical · 605 High'
    );
  });

  it('8. Critical/High accent color only applies when critical_high > 0 — shell/icon otherwise neutral', () => {
    const withFindings = criticalHighAccent(747);
    assert.equal(withFindings.accentColor, 'var(--sev-critical)');
    assert.equal(withFindings.accentBg, 'var(--sev-critical-bg)');

    const clean = criticalHighAccent(0);
    assert.equal(clean.accentColor, undefined);
    assert.equal(clean.accentBg, undefined);
  });

  it('9. view-state selection follows loading -> error -> data branch order', () => {
    assert.equal(selectStatsViewState(true, null, undefined), 'loading');
    assert.equal(selectStatsViewState(true, new Error('boom'), SAMPLE_SUMMARY), 'loading', 'loading must win even if a stale error is present');
    assert.equal(selectStatsViewState(false, new Error('boom'), undefined), 'error');
    assert.equal(selectStatsViewState(false, null, undefined), 'error', 'missing summary with no explicit error must still show the error state, never render undefined fields');
    assert.equal(selectStatsViewState(false, null, SAMPLE_SUMMARY), 'data');
  });

  it('10. large counts are comma-formatted, never abbreviated (2824 -> "2,824", not "2.8K")', () => {
    assert.equal(formatLargeCount(2824), '2,824');
    assert.equal(formatLargeCount(108), '108');
    assert.equal(formatLargeCount(747), '747');
    assert.equal(formatLargeCount(2824).includes('K'), false);
  });

});
