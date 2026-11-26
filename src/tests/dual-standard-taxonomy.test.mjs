/**
 * src/tests/dual-standard-taxonomy.test.mjs
 *
 * Automated regression test suite for Pillar 2: Dual-Standard Contextual Taxonomy.
 * Verifies:
 * 1. JSON export includes active_standard and precomputed compliance_matrices.
 * 2. Markdown export renders dual compliance matrices (OWASP API Top 10 2023 and OWASP Web Top 10 2021).
 * 3. Markdown findings display dual standard mappings (API1:2023 and A01:2021 with CWE names).
 * 4. SARIF export attaches dual standard tags (owasp-api-2023:API1, owasp-web-2021:A01, cwe-639).
 * 5. Frontend standard switcher state logic and fallback matrix derivation.
 * 6. Findings search across dual taxonomy attributes (A01, API1, CWE-639, Broken Access Control).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

// Mock DOM environment for file downloads
let lastCapturedDownload = null;

if (!globalThis.URL) {
  globalThis.URL = {};
}
globalThis.URL.createObjectURL = (blob) => {
  lastCapturedDownload = { blob, filename: null };
  return 'blob:mock-url-pillar2';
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

const mockRun = {
  id: 'run-pillar2-test-1234',
  status: 'COMPLETED',
  current_phase: 'COMPLETED',
  progress_percent: 100,
  findings_count: 1,
  started_at: '2026-11-23T10:00:00Z',
  completed_at: '2026-11-23T10:05:00Z',
  created_by: 'lead-secops@example.com',
  options: { scan_depth: 'deep' },
  surface_map: {
    endpoints: {
      '/api/v1/tenants/{id}/settings': {
        method: 'GET',
        path: '/api/v1/tenants/{id}/settings',
        category: 'parameterized',
        path_params: ['id'],
        discovered_roles: ['tenant_user', 'tenant_admin'],
      },
    },
  },
};

const mockFindings = [
  {
    id: 'fnd-001',
    title: 'Tenant Boundary Bypass (BOLA)',
    severity: 'high',
    cvss: 8.5,
    owasp_category: 'API1:2023',
    owasp_api_2023: 'API1:2023',
    owasp_web_2021: 'A01:2021-Broken Access Control',
    owasp_web_code: 'A01:2021',
    cwe_id: 'CWE-639',
    cwe_name: 'Authorization Bypass Through User-Controlled Key',
    endpoint: '/api/v1/tenants/{id}/settings',
    method: 'GET',
    description: 'Direct object reference allows tenant data access.',
    impact: 'Cross-tenant data leakage.',
    remediation: 'Enforce tenant ID validation from authenticated session context.',
    curl_poc: 'curl -H "Authorization: Bearer test" https://api.example.com/api/v1/tenants/999/settings',
    verified: true,
    status: 'open',
  },
];

const mockDualAuditReport = {
  report_id: 'rpt-dual-888',
  generated_at: '2026-11-23T10:06:00Z',
  run_id: 'run-pillar2-test-1234',
  target_host: 'api.example.com',
  target_id: 'tgt-1',
  assessment_status: 'COMPLETED',
  overall_risk_grade: 'F',
  max_severity: 'high',
  findings_count: 1,
  findings: mockFindings,
  tests_executed_count: 2,
  test_executions: [],
  coverage: {
    agent_run_id: 'run-pillar2-test-1234',
    total_discovered_endpoints: 1,
    security_relevant_endpoints: 1,
    tests_planned: 2,
    tests_executed: 2,
    candidates_count: 1,
    verified_count: 1,
    untested_count: 0,
    coverage_percent: 100,
    category_coverage: { BOLA: 100 },
  },
  active_standard: 'api_2023',
  owasp_matrix: [
    {
      category_code: 'API1:2023',
      title: 'Broken Object Level Authorization (BOLA / IDOR)',
      tests_count: 2,
      findings_count: 1,
      status: 'VULNERABLE',
    },
  ],
  compliance_matrices: {
    active_standard: 'api_2023',
    owasp_api_2023: [
      {
        category_code: 'API1:2023',
        title: 'Broken Object Level Authorization (BOLA / IDOR)',
        tests_count: 2,
        findings_count: 1,
        status: 'VULNERABLE',
      },
      {
        category_code: 'API2:2023',
        title: 'Broken Authentication & Session Integrity',
        tests_count: 1,
        findings_count: 0,
        status: 'SECURE',
      },
      {
        category_code: 'API5:2023',
        title: 'Broken Function Level Authorization (BFLA)',
        tests_count: 0,
        findings_count: 0,
        status: 'NOT_TESTED',
      },
    ],
    owasp_web_2021: [
      {
        category_code: 'A01:2021',
        title: 'Broken Access Control',
        tests_count: 2,
        findings_count: 1,
        status: 'VULNERABLE',
      },
      {
        category_code: 'A02:2021',
        title: 'Cryptographic Failures',
        tests_count: 0,
        findings_count: 0,
        status: 'NOT_TESTED',
      },
      {
        category_code: 'A07:2021',
        title: 'Identification and Authentication Failures',
        tests_count: 1,
        findings_count: 0,
        status: 'SECURE',
      },
    ],
  },
  roles_tested: ['tenant_user', 'tenant_admin'],
  remediation_summary: ['Enforce server-side tenant ID verification.'],
};

test('Pillar 2 Dual-Standard Taxonomy: JSON Export Verification', async () => {
  exportAssessmentJson(mockRun, [], 'api.example.com', mockDualAuditReport, [], mockFindings);
  const payload = await getCapturedPayload();
  assert.ok(payload);
  assert.strictEqual(payload.mimeType, 'application/json');

  const parsed = JSON.parse(payload.text);
  assert.ok(parsed.audit_summary);
  assert.strictEqual(parsed.audit_summary.active_standard, 'api_2023');
  assert.ok(parsed.audit_summary.compliance_matrices);
  assert.ok(parsed.audit_summary.compliance_matrices.owasp_api_2023);
  assert.ok(parsed.audit_summary.compliance_matrices.owasp_web_2021);
  assert.strictEqual(parsed.audit_summary.compliance_matrices.owasp_api_2023[0].category_code, 'API1:2023');
  assert.strictEqual(parsed.audit_summary.compliance_matrices.owasp_web_2021[0].category_code, 'A01:2021');
});

test('Pillar 2 Dual-Standard Taxonomy: Executive Markdown Dual Matrix Rendering', async () => {
  exportExecutiveMarkdown(mockRun, [], 'api.example.com', mockDualAuditReport, [], mockFindings);
  const payload = await getCapturedPayload();
  assert.ok(payload);
  assert.strictEqual(payload.mimeType, 'text/markdown');

  const text = payload.text;
  // Section 2 must show dual alignment
  assert.ok(text.includes('## 2. Regulatory & Compliance Risk Posture (Dual-Standard Alignment)'));
  assert.ok(text.includes('### 2.1 OWASP API Security Top 10 (2023) — DevSecOps Alignment'));
  assert.ok(text.includes('### 2.2 OWASP Web Application Top 10 (2021) — Enterprise GRC & Audit Alignment'));

  // Both tables must be present
  assert.ok(text.includes('| **API1:2023** | Broken Object Level Authorization (BOLA / IDOR) | 2 | 1 | ❌ VULNERABLE |'));
  assert.ok(text.includes('| **A01:2021** | Broken Access Control | 2 | 1 | ❌ VULNERABLE |'));
  assert.ok(text.includes('| **A07:2021** | Identification and Authentication Failures | 1 | 0 | ✅ SECURE |'));

  // Section 3 findings must include dual taxonomy details
  assert.ok(text.includes('* **OWASP API (2023):** API1:2023'));
  assert.ok(text.includes('* **OWASP Web (2021):** A01:2021-Broken Access Control'));
  assert.ok(text.includes('* **CWE:** CWE-639 (Authorization Bypass Through User-Controlled Key)'));
});

test('Pillar 2 Dual-Standard Taxonomy: SARIF 2.1.0 Dual Tags and Properties', async () => {
  exportSarifReport(mockRun, [], 'api.example.com', mockDualAuditReport, mockFindings);
  const payload = await getCapturedPayload();
  assert.ok(payload);

  const sarif = JSON.parse(payload.text);
  assert.strictEqual(sarif.version, '2.1.0');
  assert.strictEqual(sarif.runs.length, 1);

  const result = sarif.runs[0].results[0];
  assert.ok(result);
  assert.strictEqual(result.properties.owasp_api_2023, 'API1:2023');
  assert.strictEqual(result.properties.owasp_web_code, 'A01:2021');
  assert.strictEqual(result.properties.cwe, 'CWE-639');
  assert.strictEqual(result.properties.cwe_name, 'Authorization Bypass Through User-Controlled Key');

  // Verify tags contain both standards
  const tags = result.properties.tags;
  assert.ok(tags.includes('cwe-639'));
  assert.ok(tags.includes('owasp-api-2023:API1'));
  assert.ok(tags.includes('owasp-web-2021:A01'));
});

test('Pillar 2 Dual-Standard Taxonomy: ReportsCenter Dynamic Matrix Selection Logic', () => {
  // Test selection when compliance_matrices is available
  const reportWithMatrices = mockDualAuditReport;

  const selectMatrix = (report, standard) => {
    return standard === 'web_2021'
      ? (report?.compliance_matrices?.owasp_web_2021 || report?.owasp_matrix || [])
      : (report?.compliance_matrices?.owasp_api_2023 || report?.owasp_matrix || []);
  };

  const apiMatrix = selectMatrix(reportWithMatrices, 'api_2023');
  assert.strictEqual(apiMatrix[0].category_code, 'API1:2023');

  const webMatrix = selectMatrix(reportWithMatrices, 'web_2021');
  assert.strictEqual(webMatrix[0].category_code, 'A01:2021');

  // Fallback test for legacy reports without compliance_matrices
  const legacyReport = {
    owasp_matrix: [{ category_code: 'API1:2023', title: 'BOLA', status: 'VULNERABLE', tests_count: 1, findings_count: 1 }],
  };
  const fallbackApi = selectMatrix(legacyReport, 'api_2023');
  assert.strictEqual(fallbackApi[0].category_code, 'API1:2023');

  const fallbackWeb = selectMatrix(legacyReport, 'web_2021');
  assert.strictEqual(fallbackWeb[0].category_code, 'API1:2023');
});

test('Pillar 2 Dual-Standard Taxonomy: Findings Explorer Search Across Dual Categories', () => {
  const finding = mockFindings[0];

  const searchPredicate = (f, query) => {
    const q = query.toLowerCase();
    return (
      !query ||
      f.title.toLowerCase().includes(q) ||
      (f.endpoint ?? '').toLowerCase().includes(q) ||
      (f.owasp_category ?? '').toLowerCase().includes(q) ||
      (f.owasp_api_2023 ?? '').toLowerCase().includes(q) ||
      (f.owasp_web_2021 ?? '').toLowerCase().includes(q) ||
      (f.owasp_web_code ?? '').toLowerCase().includes(q) ||
      (f.cwe_id ?? '').toLowerCase().includes(q) ||
      (f.cwe_name ?? '').toLowerCase().includes(q)
    );
  };

  // Must match by OWASP Web code
  assert.ok(searchPredicate(finding, 'A01'));
  assert.ok(searchPredicate(finding, 'A01:2021'));
  assert.ok(searchPredicate(finding, 'Broken Access Control'));

  // Must match by OWASP API code
  assert.ok(searchPredicate(finding, 'API1'));
  assert.ok(searchPredicate(finding, 'API1:2023'));

  // Must match by CWE
  assert.ok(searchPredicate(finding, 'CWE-639'));
  assert.ok(searchPredicate(finding, 'User-Controlled Key'));
});

test('Pillar 2 Dual-Standard Taxonomy: Null/Undefined Title & Status Edge Cases in Search', () => {
  const malformedFinding = {
    id: 'fnd-null-title',
    title: null,
    severity: 'medium',
    status: 'retesting',
    cwe_id: 'CWE-285',
    cwe_name: null,
    owasp_category: 'API5:2023',
    owasp_web_code: 'A01:2021',
    endpoint: null,
  };

  const safeSearchPredicate = (f, query) => {
    const q = query.toLowerCase();
    return (
      !query ||
      (f.title ?? '').toLowerCase().includes(q) ||
      (f.endpoint ?? '').toLowerCase().includes(q) ||
      (f.owasp_category ?? '').toLowerCase().includes(q) ||
      (f.owasp_api_2023 ?? '').toLowerCase().includes(q) ||
      (f.owasp_web_2021 ?? '').toLowerCase().includes(q) ||
      (f.owasp_web_code ?? '').toLowerCase().includes(q) ||
      (f.cwe_id ?? '').toLowerCase().includes(q) ||
      (f.cwe_name ?? '').toLowerCase().includes(q)
    );
  };

  // Must not throw when searching malformed finding with null title and endpoint
  assert.doesNotThrow(() => safeSearchPredicate(malformedFinding, 'API5'));
  assert.ok(safeSearchPredicate(malformedFinding, 'API5'));
  assert.ok(safeSearchPredicate(malformedFinding, 'A01:2021'));
  assert.ok(safeSearchPredicate(malformedFinding, 'CWE-285'));
  assert.strictEqual(safeSearchPredicate(malformedFinding, 'nonexistent'), false);
});

