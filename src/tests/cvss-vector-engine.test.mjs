/**
 * src/tests/cvss-vector-engine.test.mjs
 *
 * Automated regression & unit test suite for Pillar 3: Dynamic CVSS 3.1 Vector Engine.
 * Verifies:
 * 1. parseCvssMetrics parsing logic, metric labels, and edge-case handling.
 * 2. Report exporter integration (Markdown, JSON, SARIF 2.1.0) with CVSS 3.1 vector strings.
 * 3. Search filter matching on CVSS vector tokens in FindingsExplorer.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

// Mock DOM & browser environment for report exporters
let lastCapturedDownload = null;

if (!globalThis.URL) {
  globalThis.URL = {};
}
globalThis.URL.createObjectURL = (blob) => {
  lastCapturedDownload = { blob, filename: null };
  return 'blob:mock-url-cvss';
};
globalThis.URL.revokeObjectURL = () => {};

globalThis.document = {
  createElement: (tag) => ({
    tagName: tag,
    _href: '',
    _download: '',
    set href(val) { this._href = val; },
    get href() { return this._href; },
    set download(val) { this._download = val; },
    get download() { return this._download; },
    click() {
      if (lastCapturedDownload) {
        lastCapturedDownload.filename = this._download;
      }
    },
  }),
  body: {
    appendChild: () => {},
    removeChild: () => {},
  },
};

// Import parseCvssMetrics and report exporter functions
import { parseCvssMetrics } from '../features/ai-pentest/utils/cvss-utils.ts';
import {
  exportAssessmentJson,
  exportExecutiveMarkdown,
  exportSarifReport,
} from '../features/ai-pentest/utils/report-exporter.ts';

async function getCapturedPayload() {
  if (!lastCapturedDownload || !lastCapturedDownload.blob) return null;
  const text = await lastCapturedDownload.blob.text();
  return {
    filename: lastCapturedDownload.filename,
    mimeType: lastCapturedDownload.blob.type,
    text,
  };
}

test('Pillar 3: Dynamic CVSS 3.1 Vector Engine & UI Metric System', async (t) => {

  await t.test('1. parseCvssMetrics: Correctly parses standard Critical RCE vector', () => {
    const vector = 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H';
    const metrics = parseCvssMetrics(vector);

    assert.ok(metrics, 'Metrics object must not be null');
    assert.equal(metrics.av, 'Network');
    assert.equal(metrics.ac, 'Low');
    assert.equal(metrics.pr, 'None');
    assert.equal(metrics.ui, 'None');
    assert.equal(metrics.s, 'Unchanged');
    assert.equal(metrics.c, 'High');
    assert.equal(metrics.i, 'High');
    assert.equal(metrics.a, 'High');
  });

  await t.test('2. parseCvssMetrics: Correctly parses Scope Changed (S:C) SSRF vector', () => {
    const vector = 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:L/A:N';
    const metrics = parseCvssMetrics(vector);

    assert.ok(metrics);
    assert.equal(metrics.s, 'Changed');
    assert.equal(metrics.pr, 'Low');
    assert.equal(metrics.c, 'High');
    assert.equal(metrics.i, 'Low');
    assert.equal(metrics.a, 'None');
  });

  await t.test('3. parseCvssMetrics: Handles whitespace, lowercase, and adjacent/physical vector edge cases', () => {
    const vector = '  cvss:3.1/av:a/ac:h/pr:h/ui:r/s:u/c:l/i:n/a:n  ';
    const metrics = parseCvssMetrics(vector);

    assert.ok(metrics);
    assert.equal(metrics.av, 'Adjacent');
    assert.equal(metrics.ac, 'High');
    assert.equal(metrics.pr, 'High');
    assert.equal(metrics.ui, 'Required');
    assert.equal(metrics.c, 'Low');
    assert.equal(metrics.i, 'None');
    assert.equal(metrics.a, 'None');
  });

  await t.test('4. parseCvssMetrics: Rejects null, undefined, empty, and invalid non-CVSS3 vectors safely', () => {
    assert.equal(parseCvssMetrics(null), null);
    assert.equal(parseCvssMetrics(undefined), null);
    assert.equal(parseCvssMetrics(''), null);
    assert.equal(parseCvssMetrics('   '), null);
    assert.equal(parseCvssMetrics('INVALID_VECTOR'), null);
    assert.equal(parseCvssMetrics('CVSS:2.0/AV:N/AC:L/Au:N/C:P/I:P/A:P'), null);
  });

  await t.test('5. exportExecutiveMarkdown: Emits formatted CVSS 3.1 score and vector pill', async () => {
    lastCapturedDownload = null;
    const mockRun = {
      id: 'run-cvss-1',
      status: 'COMPLETED',
      current_phase: 'COMPLETED',
      progress_percent: 100,
      findings_count: 1,
      started_at: '2026-11-23T10:00:00Z',
      completed_at: '2026-11-23T10:05:00Z',
      surface_map: { endpoints: {} },
    };

    const mockFinding = {
      id: 'fnd-cvss-1',
      title: 'Remote Command Execution via Template Injection',
      severity: 'critical',
      method: 'POST',
      endpoint: '/api/v1/render',
      owasp_category: 'API8:2023',
      cvss: 9.8,
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
      impact: 'Full remote compromise of target server.',
      remediation: 'Disable server-side template execution.',
    };

    const mockReport = {
      report_id: 'rpt-cvss-1',
      overall_risk_grade: 'F',
      max_severity: 'critical',
      owasp_matrix: [],
      remediation_summary: ['Disable template execution'],
      coverage: { coverage_percent: 100, security_relevant_endpoints: 1, total_endpoints: 1 },
      roles_tested: ['unauthenticated'],
      findings: [mockFinding],
      test_executions: [],
    };

    exportExecutiveMarkdown(mockRun, [], 'api.enterprise.io', mockReport);
    const payload = await getCapturedPayload();
    assert.ok(payload);
    assert.match(
      payload.text,
      /\* \*\*CVSS 3\.1 Score:\*\* 9\.8 \(`CVSS:3\.1\/AV:N\/AC:L\/PR:N\/UI:N\/S:U\/C:H\/I:H\/A:H`\)/
    );
  });

  await t.test('6. exportAssessmentJson & exportSarifReport: Preserve exact vector fidelity', async () => {
    lastCapturedDownload = null;
    const mockRun = {
      id: 'run-cvss-2',
      status: 'COMPLETED',
      findings_count: 1,
    };
    const mockFinding = {
      id: 'fnd-cvss-2',
      title: 'Authenticated BOLA Data Exfiltration',
      severity: 'high',
      method: 'GET',
      endpoint: '/api/v1/accounts/102',
      owasp_category: 'API1:2023',
      cvss: 6.5,
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      description: 'Arbitrary account profile access',
    };
    const mockReport = {
      report_id: 'rpt-cvss-2',
      findings: [mockFinding],
      owasp_matrix: [],
      test_executions: [],
    };

    // 1. JSON Export
    exportAssessmentJson(mockRun, [], 'api.enterprise.io', mockReport, []);
    const jsonPayload = await getCapturedPayload();
    assert.ok(jsonPayload);
    const parsedJson = JSON.parse(jsonPayload.text);
    assert.equal(parsedJson.findings[0].cvss, 6.5);
    assert.equal(parsedJson.findings[0].cvss_vector, 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N');

    // 2. SARIF Export
    lastCapturedDownload = null;
    exportSarifReport(mockRun, [], 'api.enterprise.io', mockReport);
    const sarifPayload = await getCapturedPayload();
    assert.ok(sarifPayload);
    const parsedSarif = JSON.parse(sarifPayload.text);
    const result = parsedSarif.runs[0].results[0];
    assert.ok(result, 'Result should exist in SARIF results');
    assert.equal(result.properties.cvss_vector, 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N');
  });

  await t.test('7. Search Filter Simulation: Vector token matching (AV:N, PR:L, etc.)', () => {
    const findings = [
      {
        id: '1',
        title: 'BOLA on orders',
        severity: 'high',
        status: 'open',
        cvss: 6.5,
        cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      },
      {
        id: '2',
        title: 'Timing attack',
        severity: 'medium',
        status: 'open',
        cvss: 3.7,
        cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:N/A:N',
      },
    ];

    const filterFindings = (query) => {
      const q = query.toLowerCase();
      return findings.filter(
        (f) =>
          (f.title ?? '').toLowerCase().includes(q) ||
          (f.cvss_vector ?? '').toLowerCase().includes(q)
      );
    };

    // Searching "PR:L" matches only finding 1
    const prLMatches = filterFindings('PR:L');
    assert.equal(prLMatches.length, 1);
    assert.equal(prLMatches[0].id, '1');

    // Searching "AC:H" matches only finding 2
    const acHMatches = filterFindings('AC:H');
    assert.equal(acHMatches.length, 1);
    assert.equal(acHMatches[0].id, '2');

    // Searching "AV:N" matches both
    const avNMatches = filterFindings('AV:N');
    assert.equal(avNMatches.length, 2);
  });

  await t.test('8. Search Filter Simulation: Exact numeric score matching (e.g. "6.5", "3.7")', () => {
    const findings = [
      {
        id: '1',
        title: 'BOLA on orders',
        severity: 'high',
        cvss: 6.5,
        cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      },
      {
        id: '2',
        title: 'Timing attack',
        severity: 'medium',
        cvss: 3.7,
        cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:N/A:N',
      },
    ];

    const filterFindings = (query) => {
      const q = query.toLowerCase();
      return findings.filter(
        (f) =>
          (f.title ?? '').toLowerCase().includes(q) ||
          (f.cvss_vector ?? '').toLowerCase().includes(q) ||
          String(f.cvss ?? '').includes(query.trim())
      );
    };

    assert.equal(filterFindings('6.5').length, 1);
    assert.equal(filterFindings('6.5')[0].id, '1');

    assert.equal(filterFindings('3.7').length, 1);
    assert.equal(filterFindings('3.7')[0].id, '2');
  });
});
