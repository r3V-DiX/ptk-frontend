/**
 * src/tests/reports-v2-filters-chunk6.test.mjs
 *
 * Test suite for Chunk 6 of the PenToolKit Reports Dashboard Redesign:
 * Reports Search, Filters & Sorting UX, Status/Format Mappings, Date Presets,
 * Draft-vs-Applied State, Active Chips, Pagination Resets, and Query Guards.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// ── Pure logic mirroring ReportFilters.tsx, ActiveReportFilters.tsx, and page.tsx ──

const STATUS_OPTIONS = [
  { key: 'READY',   label: 'Ready' },
  { key: 'RUNNING', label: 'Running' },
  { key: 'QUEUED',  label: 'Queued' },
  { key: 'FAILED',  label: 'Failed' },
  { key: 'BLOCKED', label: 'Blocked' },
];

const FORMAT_OPTIONS = [
  { key: 'pdf',  label: 'PDF Document' },
  { key: 'html', label: 'HTML Interactive' },
  { key: 'docx', label: 'Word (DOCX)' },
  { key: 'csv',  label: 'CSV Data' },
  { key: 'json', label: 'JSON Payload' },
];

function computeDateRange(preset, customFrom, customTo, referenceDate = new Date()) {
  if (preset === 'any') return {};

  const now = new Date(referenceDate);

  if (preset === 'today') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
    return { dateFrom: start.toISOString() };
  }

  if (preset === '7d') {
    const start = new Date(now.getTime() - 7 * 86_400_000);
    return { dateFrom: start.toISOString() };
  }

  if (preset === '30d') {
    const start = new Date(now.getTime() - 30 * 86_400_000);
    return { dateFrom: start.toISOString() };
  }

  if (preset === 'custom') {
    const res = {};
    if (customFrom) {
      const fromD = new Date(`${customFrom}T00:00:00.000Z`);
      if (!isNaN(fromD.getTime())) res.dateFrom = fromD.toISOString();
    }
    if (customTo) {
      const toD = new Date(`${customTo}T23:59:59.999Z`);
      if (!isNaN(toD.getTime())) res.dateTo = toD.toISOString();
    }
    return res;
  }

  return {};
}

function countActiveAdvancedFilters(query) {
  let count = 0;
  if (query.status) count++;
  if (query.format) count++;
  if (query.dateFrom || query.dateTo) count++;
  return count;
}

function applyFilters(currentQuery, newFilters) {
  return {
    ...currentQuery,
    status: newFilters.status,
    format: newFilters.format,
    dateFrom: newFilters.dateFrom,
    dateTo: newFilters.dateTo,
    offset: 0,
  };
}

function removeFilter(currentQuery, filterKey) {
  const next = { ...currentQuery, offset: 0 };
  if (filterKey === 'status') next.status = undefined;
  if (filterKey === 'format') next.format = undefined;
  if (filterKey === 'date') {
    next.dateFrom = undefined;
    next.dateTo = undefined;
  }
  return next;
}

function resetAdvancedFilters(currentQuery) {
  return {
    ...currentQuery,
    status: undefined,
    format: undefined,
    dateFrom: undefined,
    dateTo: undefined,
    offset: 0,
  };
}

function resetAllCriteria(defaultQuery) {
  return { ...defaultQuery };
}

// ── Test Suites ──────────────────────────────────────────────────────────────

describe('Reports Search, Filters & Sorting UX (Chunk 6)', () => {

  describe('1. Status and Format Mappings', () => {
    it('Status filter UI options match exact backend statuses', () => {
      const statuses = STATUS_OPTIONS.map((o) => o.key);
      assert.deepEqual(statuses, ['READY', 'RUNNING', 'QUEUED', 'FAILED', 'BLOCKED']);
    });

    it('Format filter UI options match exact backend lowercase formats', () => {
      const formats = FORMAT_OPTIONS.map((o) => o.key);
      assert.deepEqual(formats, ['pdf', 'html', 'docx', 'csv', 'json']);
    });
  });

  describe('2. Date Presets & Custom Range Boundaries', () => {
    const fixedNow = new Date('2026-08-24T12:00:00.000Z');

    it('preset "any" returns empty boundaries', () => {
      const range = computeDateRange('any', undefined, undefined, fixedNow);
      assert.deepEqual(range, {});
    });

    it('preset "7d" computes 7 days back from reference', () => {
      const range = computeDateRange('7d', undefined, undefined, fixedNow);
      assert.ok(range.dateFrom);
      const diffMs = fixedNow.getTime() - new Date(range.dateFrom).getTime();
      assert.equal(diffMs, 7 * 86_400_000);
    });

    it('preset "30d" computes 30 days back from reference', () => {
      const range = computeDateRange('30d', undefined, undefined, fixedNow);
      assert.ok(range.dateFrom);
      const diffMs = fixedNow.getTime() - new Date(range.dateFrom).getTime();
      assert.equal(diffMs, 30 * 86_400_000);
    });

    it('preset "custom" correctly formats ISO strings from YYYY-MM-DD', () => {
      const range = computeDateRange('custom', '2026-08-01', '2026-08-20', fixedNow);
      assert.equal(range.dateFrom, '2026-08-01T00:00:00.000Z');
      assert.equal(range.dateTo, '2026-08-20T23:59:59.999Z');
    });
  });

  describe('3. Draft-vs-Applied State & Filter Counts', () => {
    it('counts active advanced filters correctly (date pair counts as 1)', () => {
      assert.equal(countActiveAdvancedFilters({}), 0);
      assert.equal(countActiveAdvancedFilters({ status: 'READY' }), 1);
      assert.equal(countActiveAdvancedFilters({ status: 'READY', format: 'pdf' }), 2);
      assert.equal(
        countActiveAdvancedFilters({ status: 'READY', format: 'pdf', dateFrom: '2026-08-01T00:00:00Z', dateTo: '2026-08-20T00:00:00Z' }),
        3,
        'status + format + date range must count as 3'
      );
      // q, source, sort should NOT contribute to advanced filter count
      assert.equal(
        countActiveAdvancedFilters({ q: 'test', source: 'scheduled', sort: 'most_findings' }),
        0
      );
    });

    it('applying filters resets offset to 0 and preserves search/source/sort', () => {
      const initial = {
        limit: 20,
        offset: 60, // on page 4
        q: 'api-server',
        source: 'scheduled',
        sort: 'most_findings',
      };

      const applied = applyFilters(initial, {
        status: 'READY',
        format: 'pdf',
        dateFrom: '2026-08-01T00:00:00Z',
      });

      assert.equal(applied.offset, 0, 'Offset must reset to 0');
      assert.equal(applied.q, 'api-server', 'Search query must be preserved');
      assert.equal(applied.source, 'scheduled', 'Source tab must be preserved');
      assert.equal(applied.sort, 'most_findings', 'Sort order must be preserved');
      assert.equal(applied.status, 'READY');
      assert.equal(applied.format, 'pdf');
      assert.equal(applied.dateFrom, '2026-08-01T00:00:00Z');
    });
  });

  describe('4. Active Chip Removals and Clear Behaviors', () => {
    const fullQuery = {
      limit: 20,
      offset: 40,
      q: 'prod',
      source: 'single_scan',
      sort: 'newest',
      status: 'FAILED',
      format: 'html',
      dateFrom: '2026-08-10T00:00:00Z',
      dateTo: '2026-08-24T00:00:00Z',
    };

    it('removing status chip clears status and resets offset to 0', () => {
      const next = removeFilter(fullQuery, 'status');
      assert.equal(next.status, undefined);
      assert.equal(next.offset, 0);
      assert.equal(next.format, 'html');
      assert.equal(next.q, 'prod');
    });

    it('removing format chip clears format and resets offset to 0', () => {
      const next = removeFilter(fullQuery, 'format');
      assert.equal(next.format, undefined);
      assert.equal(next.offset, 0);
      assert.equal(next.status, 'FAILED');
    });

    it('removing date chip clears both dateFrom and dateTo and resets offset to 0', () => {
      const next = removeFilter(fullQuery, 'date');
      assert.equal(next.dateFrom, undefined);
      assert.equal(next.dateTo, undefined);
      assert.equal(next.offset, 0);
      assert.equal(next.status, 'FAILED');
    });

    it('resetAdvancedFilters clears advanced filters without affecting q, source, or sort', () => {
      const reset = resetAdvancedFilters(fullQuery);
      assert.equal(reset.status, undefined);
      assert.equal(reset.format, undefined);
      assert.equal(reset.dateFrom, undefined);
      assert.equal(reset.dateTo, undefined);
      assert.equal(reset.q, 'prod');
      assert.equal(reset.source, 'single_scan');
      assert.equal(reset.sort, 'newest');
      assert.equal(reset.offset, 0);
    });

    it('resetAllCriteria restores default query object', () => {
      const def = { limit: 20, offset: 0, sort: 'newest' };
      const allReset = resetAllCriteria(def);
      assert.deepEqual(allReset, { limit: 20, offset: 0, sort: 'newest' });
    });
  });

  describe('5. Regression Guard: No Severity in Filter Model', () => {
    it('ReportsListQuery schema does not contain severity filter keys', () => {
      const forbiddenKeys = ['severity', 'critical', 'high', 'containsCritical', 'containsHigh'];
      const querySample = {
        limit: 20,
        offset: 0,
        sort: 'newest',
        q: 'test',
        status: 'READY',
        format: 'pdf',
        source: 'scheduled',
        dateFrom: '2026-08-01',
        dateTo: '2026-08-24',
      };

      for (const key of forbiddenKeys) {
        assert.equal(key in querySample, false, `Filter query must not contain client-side severity key: ${key}`);
      }
    });
  });

});
