/**
 * src/tests/reports-v2-list-summary.test.mjs
 *
 * Test suite for the Reports List + Summary frontend data layer
 * (Chunk 3 — Reports Dashboard Redesign). Mirrors the style/conventions of
 * src/tests/reports-v2-lifecycle.test.mjs: plain Node test runner
 * (`node --test`), pure-function re-implementations of the real service
 * logic (this repo has no Jest/Vitest/RTL, so .ts modules using the `@/`
 * path alias can't be imported directly here — see that file's precedent).
 *
 * The functions below are deliberately kept in lockstep with
 * src/features/reports/services/reports-list.service.ts's actual
 * implementation (listReports()'s param-building, normalizeReportsListResponse()) —
 * if that file's logic changes, these must be updated to match, exactly
 * the same maintenance contract the existing lifecycle test already has.
 *
 * Verifies:
 *   1-8.  listReports() query serialization — every filter, and that
 *         undefined/empty filters are never sent
 *   9.    listReports() response mapping (items + pagination)
 *   10.   getReportsSummary() response mapping
 *   11.   ReportStatus includes BLOCKED (not silently dropped)
 *   12.   ReportsSummaryRange accepts exactly 7d/30d/90d
 *   13.   Default query values match the documented defaults
 *   14.   Org-scoped query keys (list + summary) never collide across orgs
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// ── Pure re-implementations mirroring reports-list.service.ts ──────────────

const DEFAULT_REPORTS_LIST_QUERY = { limit: 20, offset: 0, sort: 'newest' };
const DEFAULT_REPORTS_SUMMARY_RANGE = '30d';

function buildListReportsParams(query = {}) {
  const {
    limit = DEFAULT_REPORTS_LIST_QUERY.limit,
    offset = DEFAULT_REPORTS_LIST_QUERY.offset,
    q,
    status,
    format,
    source,
    dateFrom,
    dateTo,
    sort = DEFAULT_REPORTS_LIST_QUERY.sort,
  } = query;

  const params = { limit, offset, sort };
  const trimmedQ = q?.trim();
  if (trimmedQ) params.q = trimmedQ;
  if (status) params.status = status;
  if (format) params.format = format;
  if (source) params.source = source;
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;
  return params;
}

function normalizeReportsListResponse(resData) {
  const rawList = resData?.items ?? resData?.data ?? (Array.isArray(resData) ? resData : []);
  const items = Array.isArray(rawList) ? rawList : [];
  const metaPag = resData?.meta?.pagination;
  const total = metaPag?.total ?? resData?.total ?? items.length;
  const limit = metaPag?.limit ?? resData?.limit ?? DEFAULT_REPORTS_LIST_QUERY.limit;
  const offset = metaPag?.offset ?? resData?.offset ?? DEFAULT_REPORTS_LIST_QUERY.offset;
  const has_more = metaPag?.has_more ?? (offset + items.length < total);
  return {
    items,
    pagination: {
      total,
      limit,
      offset,
      has_more,
    },
  };
}

function normalizeReportsSummary(resData) {
  return resData?.data ?? resData;
}

function reportsListQueryKey(orgId, query) {
  return ['reports-list', orgId, query];
}

function reportsSummaryQueryKey(orgId, range) {
  return ['reports-summary', orgId, range];
}

const VALID_REPORT_STATUSES = ['QUEUED', 'RUNNING', 'READY', 'FAILED', 'BLOCKED'];
const VALID_SUMMARY_RANGES = ['7d', '30d', '90d'];

// ── Test Suites ──────────────────────────────────────────────────────────────

describe('Reports List + Summary Frontend Data Layer (Chunk 3)', () => {

  it('1. limit/offset/sort defaults are always sent even when omitted', () => {
    const params = buildListReportsParams({});
    assert.equal(params.limit, 20);
    assert.equal(params.offset, 0);
    assert.equal(params.sort, 'newest');
  });

  it('2. q is trimmed and only sent when non-empty', () => {
    assert.equal(buildListReportsParams({ q: '  pentoolkit.com  ' }).q, 'pentoolkit.com');
    assert.equal('q' in buildListReportsParams({ q: '' }), false);
    assert.equal('q' in buildListReportsParams({ q: '   ' }), false);
    assert.equal('q' in buildListReportsParams({}), false);
  });

  it('3. status/format/source are omitted when undefined, sent verbatim when present', () => {
    const empty = buildListReportsParams({});
    assert.equal('status' in empty, false);
    assert.equal('format' in empty, false);
    assert.equal('source' in empty, false);

    const filled = buildListReportsParams({ status: 'READY', format: 'pdf', source: 'scheduled' });
    assert.equal(filled.status, 'READY');
    assert.equal(filled.format, 'pdf');
    assert.equal(filled.source, 'scheduled');
  });

  it('4. dateFrom/dateTo serialize to date_from/date_to (camelCase -> snake_case at the request boundary)', () => {
    const params = buildListReportsParams({ dateFrom: '2026-08-01T00:00:00Z', dateTo: '2026-08-23T00:00:00Z' });
    assert.equal(params.date_from, '2026-08-01T00:00:00Z');
    assert.equal(params.date_to, '2026-08-23T00:00:00Z');
    assert.equal('dateFrom' in params, false);
    assert.equal('dateTo' in params, false);
  });

  it('5. undefined/null filters are never present as keys in the serialized params', () => {
    const params = buildListReportsParams({
      q: undefined, status: undefined, format: undefined, source: undefined,
      dateFrom: undefined, dateTo: undefined,
    });
    assert.deepEqual(Object.keys(params).sort(), ['limit', 'offset', 'sort']);
  });

  it('6. custom limit/offset/sort override the defaults', () => {
    const params = buildListReportsParams({ limit: 50, offset: 100, sort: 'most_findings' });
    assert.equal(params.limit, 50);
    assert.equal(params.offset, 100);
    assert.equal(params.sort, 'most_findings');
  });

  it('7. all three sort values pass through unchanged', () => {
    for (const sort of ['newest', 'oldest', 'most_findings']) {
      assert.equal(buildListReportsParams({ sort }).sort, sort);
    }
  });

  it('8. all five ReportStatus values and all five ReportFormat values serialize correctly as status/format filters', () => {
    for (const status of VALID_REPORT_STATUSES) {
      assert.equal(buildListReportsParams({ status }).status, status);
    }
    for (const format of ['html', 'pdf', 'csv', 'json', 'docx']) {
      assert.equal(buildListReportsParams({ format }).format, format);
    }
  });

  it('9. list response maps items + pagination correctly, including an empty workspace', () => {
    const raw = {
      success: true,
      data: [
        { scan_id: 'scn_1', latest_status: 'READY', report: {}, latest_ready_report: null,
          target: { display_name: 'pentoolkit.com' }, source: 'single_scan', scan_type: 'network',
          findings_count: 5, severity: { critical: 0, high: 1, medium: 2, low: 1, info: 1 },
          available_formats: ['html'] },
      ],
      meta: { pagination: { total: 108, limit: 20, offset: 0, has_more: true } },
    };
    const mapped = normalizeReportsListResponse(raw);
    assert.equal(mapped.items.length, 1);
    assert.equal(mapped.items[0].scan_id, 'scn_1');
    assert.deepEqual(mapped.pagination, { total: 108, limit: 20, offset: 0, has_more: true });

    // Unwrapped response from ptkClient interceptor: { items, total, limit, offset, has_more, _requestId }
    const unwrapped = {
      items: [
        { scan_id: 'scn_1', latest_status: 'READY', report: {}, latest_ready_report: null,
          target: { display_name: 'pentoolkit.com' }, source: 'single_scan', scan_type: 'network',
          findings_count: 5, severity: { critical: 0, high: 1, medium: 2, low: 1, info: 1 },
          available_formats: ['html'] },
      ],
      total: 108,
      limit: 20,
      offset: 0,
      has_more: true,
    };
    const unwrappedMapped = normalizeReportsListResponse(unwrapped);
    assert.equal(unwrappedMapped.items.length, 1);
    assert.equal(unwrappedMapped.items[0].scan_id, 'scn_1');
    assert.deepEqual(unwrappedMapped.pagination, { total: 108, limit: 20, offset: 0, has_more: true });

    // Empty workspace must map cleanly, not throw or produce undefined fields.
    const emptyMapped = normalizeReportsListResponse({
      success: true, data: [], meta: { pagination: { total: 0, limit: 20, offset: 0, has_more: false } },
    });
    assert.deepEqual(emptyMapped.items, []);
    assert.equal(emptyMapped.pagination.total, 0);
  });

  it('10. summary response unwraps the ApiResponse envelope correctly', () => {
    const raw = {
      success: true,
      data: {
        total_reports: 108,
        generated_this_month: 21,
        generated_previous_month: 18,
        total_findings: 2824,
        critical_high: 747,
        severity: { critical: 142, high: 605, medium: 1126, low: 821, info: 130 },
        reports_over_time: [{ date: '2026-08-01', count: 4 }],
        top_targets: [{ target: 'pentoolkit.com', findings: 842 }],
      },
    };
    const summary = normalizeReportsSummary(raw);
    assert.equal(summary.total_reports, 108);
    assert.equal(summary.critical_high, 747);
    assert.deepEqual(summary.severity, { critical: 142, high: 605, medium: 1126, low: 821, info: 130 });
    assert.equal(summary.reports_over_time[0].date, '2026-08-01');
    // No compliance/avg-report-size fields must be assumed present.
    assert.equal('compliance_reports' in summary, false);
    assert.equal('avg_report_size' in summary, false);
  });

  it('11. BLOCKED is a supported report status, not silently dropped', () => {
    assert.ok(VALID_REPORT_STATUSES.includes('BLOCKED'));
    assert.equal(VALID_REPORT_STATUSES.length, 5);
    assert.equal(buildListReportsParams({ status: 'BLOCKED' }).status, 'BLOCKED');
  });

  it('12. ReportsSummaryRange accepts exactly 7d/30d/90d, and defaults to 30d', () => {
    assert.deepEqual(VALID_SUMMARY_RANGES, ['7d', '30d', '90d']);
    assert.equal(DEFAULT_REPORTS_SUMMARY_RANGE, '30d');
  });

  it('13. default query values match the documented data-layer defaults', () => {
    assert.deepEqual(DEFAULT_REPORTS_LIST_QUERY, { limit: 20, offset: 0, sort: 'newest' });
  });

  it('14. org-scoped query keys never collide across orgs, for both list and summary', () => {
    const listKeyA = reportsListQueryKey('org_alpha', { limit: 20, offset: 0, sort: 'newest' });
    const listKeyB = reportsListQueryKey('org_beta', { limit: 20, offset: 0, sort: 'newest' });
    assert.notDeepEqual(listKeyA, listKeyB, 'reports-list cache keys across orgs must never collide');

    const summaryKeyA = reportsSummaryQueryKey('org_alpha', '30d');
    const summaryKeyB = reportsSummaryQueryKey('org_beta', '30d');
    assert.notDeepEqual(summaryKeyA, summaryKeyB, 'reports-summary cache keys across orgs must never collide');

    // Different ranges for the SAME org must also produce distinct keys.
    const summary30d = reportsSummaryQueryKey('org_alpha', '30d');
    const summary7d = reportsSummaryQueryKey('org_alpha', '7d');
    assert.notDeepEqual(summary30d, summary7d, 'reports-summary cache keys across ranges must never collide');
  });

});
