/**
 * src/tests/reports-v2-table-chunk5.test.mjs
 *
 * Test suite for Chunk 5 of the PenToolKit Reports Dashboard Redesign:
 * Reports Table, Server-Side Pagination, Usable Artifact Logic, Status &
 * Severity Presentations, and Action derivations.
 *
 * Plain Node test runner (`node --test`), mirroring the pure-function
 * testing pattern established across the test suite.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// ── Pure logic mirroring ReportsTable, ReportsTableRow, and ReportStatusBadge ──

function calculatePagination(offset, limit, total) {
  const effectiveLimit = limit > 0 ? limit : 20;
  const currentPage = Math.floor((offset ?? 0) / effectiveLimit) + 1;
  const totalPages = Math.ceil((total ?? 0) / effectiveLimit);
  return { currentPage, totalPages };
}

function calculateOffsetForPage(page, limit) {
  const effectiveLimit = limit > 0 ? limit : 20;
  return Math.max(0, (page - 1) * effectiveLimit);
}

function getGeneratedTimestamp(item) {
  if (item.latest_ready_report?.completed_at) return item.latest_ready_report.completed_at;
  if (item.report?.completed_at) return item.report.completed_at;
  return item.report?.created_at ?? null;
}

function getArtifactIdentity(item) {
  const hasUsableArtifact = item.latest_ready_report != null;
  const artifactId = item.latest_ready_report?.id ?? item.report?.id ?? '';
  const defaultFormat = item.latest_ready_report?.format ?? null;
  return { hasUsableArtifact, artifactId, defaultFormat };
}

const STATUS_CFG = {
  QUEUED:  { label: 'Queued',  color: 'var(--text-muted)' },
  RUNNING: { label: 'Running', color: 'var(--status-info)', pulse: true },
  READY:   { label: 'Ready',   color: 'var(--status-success)' },
  FAILED:  { label: 'Failed',  color: 'var(--sev-critical-dot)' },
  BLOCKED: { label: 'Blocked', color: 'var(--warning-text)' },
};

function getStatusBadgeProps(status) {
  return STATUS_CFG[status] ?? { label: status, color: 'var(--text-muted)' };
}

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'];

function normalizeSeverityBreakdown(severity = {}) {
  return SEVERITY_ORDER.map((sev) => {
    const count = severity[sev] ?? 0;
    return {
      severity: sev,
      count,
      isZero: count === 0,
      label: `${sev.charAt(0).toUpperCase()}${sev.slice(1)}: ${count}`,
    };
  });
}

function getSourcePresentation(source) {
  if (source === 'scheduled') {
    return { label: 'Scheduled', isScheduled: true };
  }
  return { label: 'Single Scan', isScheduled: false };
}

function deriveAvailableFormatActions(availableFormats, downloadingKeys = {}, scanId = '') {
  return (availableFormats ?? []).map((fmt) => {
    const isDownloading = Boolean(downloadingKeys[`${scanId}-${fmt}`]);
    return {
      format: fmt,
      isDownloading,
      label: `Download ${fmt.toUpperCase()}`,
    };
  });
}

// ── Test Suites ──────────────────────────────────────────────────────────────

describe('Reports Table & Lifecycle Pure Logic (Chunk 5)', () => {

  describe('1. Server Pagination Math', () => {
    it('calculates currentPage and totalPages correctly', () => {
      // offset 0, limit 20, total 108 -> page 1 of 6
      const p1 = calculatePagination(0, 20, 108);
      assert.equal(p1.currentPage, 1);
      assert.equal(p1.totalPages, 6);

      // offset 40, limit 20, total 108 -> page 3 of 6
      const p3 = calculatePagination(40, 20, 108);
      assert.equal(p3.currentPage, 3);
      assert.equal(p3.totalPages, 6);

      // offset 100, limit 20, total 108 -> page 6 of 6
      const p6 = calculatePagination(100, 20, 108);
      assert.equal(p6.currentPage, 6);
      assert.equal(p6.totalPages, 6);

      // 0 total -> page 1 of 0
      const pEmpty = calculatePagination(0, 20, 0);
      assert.equal(pEmpty.currentPage, 1);
      assert.equal(pEmpty.totalPages, 0);
    });

    it('calculates offset for target page correctly', () => {
      assert.equal(calculateOffsetForPage(1, 20), 0);
      assert.equal(calculateOffsetForPage(2, 20), 20);
      assert.equal(calculateOffsetForPage(5, 20), 80);
      assert.equal(calculateOffsetForPage(0, 20), 0); // safeguard
    });
  });

  describe('2. Usable Artifact & Regeneration Scenarios', () => {
    it('Failed regeneration scenario: latest_status=FAILED with older READY artifact allows view/download', () => {
      const item = {
        scan_id: 'scn_failed_regen',
        latest_status: 'FAILED',
        report: {
          id: 'rep_attempt_2',
          status: 'FAILED',
          created_at: '2026-08-24T10:00:00Z',
          completed_at: '2026-08-24T10:05:00Z',
        },
        latest_ready_report: {
          id: 'rep_older_ready',
          status: 'READY',
          format: 'pdf',
          completed_at: '2026-08-20T14:00:00Z',
        },
        available_formats: ['pdf'],
      };

      const statusProps = getStatusBadgeProps(item.latest_status);
      assert.equal(statusProps.label, 'Failed');

      const artifact = getArtifactIdentity(item);
      assert.equal(artifact.hasUsableArtifact, true, 'Older READY artifact must make hasUsableArtifact true');
      assert.equal(artifact.artifactId, 'rep_older_ready', 'Must use latest_ready_report.id');
      assert.equal(artifact.defaultFormat, 'pdf');

      const timestamp = getGeneratedTimestamp(item);
      assert.equal(timestamp, '2026-08-20T14:00:00Z', 'Generated timestamp prefers latest_ready_report.completed_at');
    });

    it('Initial failure scenario: latest_status=FAILED with no prior READY artifact disables view/download', () => {
      const item = {
        scan_id: 'scn_initial_failed',
        latest_status: 'FAILED',
        report: {
          id: 'rep_attempt_1',
          status: 'FAILED',
          created_at: '2026-08-24T09:00:00Z',
          completed_at: '2026-08-24T09:02:00Z',
        },
        latest_ready_report: null,
        available_formats: [],
      };

      const statusProps = getStatusBadgeProps(item.latest_status);
      assert.equal(statusProps.label, 'Failed');

      const artifact = getArtifactIdentity(item);
      assert.equal(artifact.hasUsableArtifact, false, 'No READY artifact means view/download is unavailable');
      assert.equal(artifact.artifactId, 'rep_attempt_1', 'Falls back to report.id');
      assert.equal(artifact.defaultFormat, null);

      const timestamp = getGeneratedTimestamp(item);
      assert.equal(timestamp, '2026-08-24T09:02:00Z', 'Falls back to report.completed_at for terminal failed attempt');
    });

    it('Running with older artifact scenario: latest_status=RUNNING keeps older READY artifact accessible', () => {
      const item = {
        scan_id: 'scn_running_regen',
        latest_status: 'RUNNING',
        report: {
          id: 'rep_attempt_running',
          status: 'RUNNING',
          created_at: '2026-08-24T11:00:00Z',
          completed_at: null,
        },
        latest_ready_report: {
          id: 'rep_older_html',
          status: 'READY',
          format: 'html',
          completed_at: '2026-08-22T08:00:00Z',
        },
        available_formats: ['html'],
      };

      const statusProps = getStatusBadgeProps(item.latest_status);
      assert.equal(statusProps.label, 'Running');
      assert.equal(statusProps.pulse, true);

      const artifact = getArtifactIdentity(item);
      assert.equal(artifact.hasUsableArtifact, true, 'Older READY artifact is accessible while new attempt runs');
      assert.equal(artifact.artifactId, 'rep_older_html');
      assert.equal(artifact.defaultFormat, 'html');

      const timestamp = getGeneratedTimestamp(item);
      assert.equal(timestamp, '2026-08-22T08:00:00Z');
    });

    it('Queued first attempt: latest_status=QUEUED without older artifact disables view/download', () => {
      const item = {
        scan_id: 'scn_fresh_queued',
        latest_status: 'QUEUED',
        report: {
          id: 'rep_fresh',
          status: 'QUEUED',
          created_at: '2026-08-24T11:30:00Z',
          completed_at: null,
        },
        latest_ready_report: null,
        available_formats: [],
      };

      const statusProps = getStatusBadgeProps(item.latest_status);
      assert.equal(statusProps.label, 'Queued');

      const artifact = getArtifactIdentity(item);
      assert.equal(artifact.hasUsableArtifact, false);
      assert.equal(artifact.artifactId, 'rep_fresh');

      const timestamp = getGeneratedTimestamp(item);
      assert.equal(timestamp, '2026-08-24T11:30:00Z', 'Falls back to report.created_at when completed_at is null');
    });

    it('Blocked report status is handled properly', () => {
      const item = {
        scan_id: 'scn_blocked',
        latest_status: 'BLOCKED',
        report: {
          id: 'rep_blocked',
          status: 'BLOCKED',
          created_at: '2026-08-24T08:00:00Z',
          completed_at: '2026-08-24T08:01:00Z',
        },
        latest_ready_report: null,
        available_formats: [],
      };

      const statusProps = getStatusBadgeProps(item.latest_status);
      assert.equal(statusProps.label, 'Blocked');
      assert.equal(statusProps.color, 'var(--warning-text)');

      const artifact = getArtifactIdentity(item);
      assert.equal(artifact.hasUsableArtifact, false);
    });
  });

  describe('3. Severity Breakdown & Accessibility Mapping', () => {
    it('preserves fixed order and mutes zero values without omitting them', () => {
      const severity = { critical: 2, high: 0, medium: 14, low: 0, info: 5 };
      const breakdown = normalizeSeverityBreakdown(severity);

      assert.deepEqual(breakdown.map((b) => b.severity), ['critical', 'high', 'medium', 'low', 'info']);
      assert.equal(breakdown[0].count, 2);
      assert.equal(breakdown[0].isZero, false);
      assert.equal(breakdown[0].label, 'Critical: 2');

      assert.equal(breakdown[1].count, 0);
      assert.equal(breakdown[1].isZero, true);
      assert.equal(breakdown[1].label, 'High: 0');

      assert.equal(breakdown[2].count, 14);
      assert.equal(breakdown[2].isZero, false);

      assert.equal(breakdown[3].count, 0);
      assert.equal(breakdown[3].isZero, true);

      assert.equal(breakdown[4].count, 5);
      assert.equal(breakdown[4].isZero, false);
    });
  });

  describe('4. Source Presentation Mapping', () => {
    it('maps single_scan and scheduled correctly', () => {
      const single = getSourcePresentation('single_scan');
      assert.equal(single.label, 'Single Scan');
      assert.equal(single.isScheduled, false);

      const scheduled = getSourcePresentation('scheduled');
      assert.equal(scheduled.label, 'Scheduled');
      assert.equal(scheduled.isScheduled, true);
    });
  });

  describe('5. Available Formats and Download Actions Derivation', () => {
    it('only lists formats present in available_formats and tracks downloading state', () => {
      const availableFormats = ['pdf', 'html'];
      const downloadingKeys = { 'scn_123-pdf': true };

      const actions = deriveAvailableFormatActions(availableFormats, downloadingKeys, 'scn_123');
      assert.equal(actions.length, 2);
      assert.equal(actions[0].format, 'pdf');
      assert.equal(actions[0].isDownloading, true);
      assert.equal(actions[1].format, 'html');
      assert.equal(actions[1].isDownloading, false);

      // Empty available_formats yields no download actions
      assert.deepEqual(deriveAvailableFormatActions([]), []);
    });
  });

  describe('6. Phase 2 Clean Table Identity & Generate Report Workflows', () => {
    it('primary row presentation uses target display_name and does not require report or scan ID', () => {
      const item = {
        scan_id: 'scan_20260824_074116_8a0fbe27',
        target: { display_name: 'rivedix.com' },
        source: 'single_scan',
        scan_type: 'quick',
        findings_count: 10,
        latest_status: 'READY',
        report: { id: 'rep_53258fd1a88f4cf6' },
        latest_ready_report: { id: 'rep_53258fd1a88f4cf6' },
      };

      const primaryTitle = item.target.display_name;
      const sourceLabel = item.source === 'scheduled' ? 'Scheduled' : 'Single Scan';
      assert.equal(primaryTitle, 'rivedix.com');
      assert.equal(sourceLabel, 'Single Scan');

      // Verify that primary display does not expose raw scan ID string
      assert.ok(!primaryTitle.includes('scan_'));
      assert.ok(!primaryTitle.includes('rep_'));
    });

    it('format entitlement lock helper respects entitlements for PDF and CSV', () => {
      const entitlements = { 'reports.export_pdf': false, 'reports.export_csv': true };
      const isFormatLocked = (fmt, isPlatformAdmin = false) => {
        if (isPlatformAdmin) return false;
        if (fmt === 'pdf') return !entitlements['reports.export_pdf'];
        if (fmt === 'csv') return !entitlements['reports.export_csv'];
        return false;
      };

      assert.equal(isFormatLocked('html'), false);
      assert.equal(isFormatLocked('pdf'), true);
      assert.equal(isFormatLocked('docx'), false);
      assert.equal(isFormatLocked('csv'), false);
      assert.equal(isFormatLocked('json'), false);

      // Platform admin bypasses all format locks
      assert.equal(isFormatLocked('pdf', true), false);
    });

    it('scans with existing reports remain eligible for selection and format regeneration', () => {
      const allCompletedScans = [
        { id: 'scan_1', status: 'completed', target: 'rivedix.com', has_report: true },
        { id: 'scan_2', status: 'completed', target: 'pentoolkit.com', has_report: false },
      ];

      // Eligibility filter only checks status === 'completed', does NOT filter out has_report
      const eligible = allCompletedScans.filter((s) => s.status === 'completed');
      assert.equal(eligible.length, 2, 'Both scans must remain eligible regardless of whether a report already exists');
      assert.equal(eligible[0].id, 'scan_1');
      assert.equal(eligible[1].id, 'scan_2');
    });
  });

});

