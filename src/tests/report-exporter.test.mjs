/**
 * src/tests/report-exporter.test.mjs
 *
 * Automated regression test suite for client-side report exporters:
 * 1. exportAssessmentJson
 * 2. exportExecutiveMarkdown
 * 3. exportSarifReport
 *
 * Validates OWASP matrix status fidelity across all 5 statuses (VULNERABLE, SECURE,
 * INCONCLUSIVE, ERROR, NOT_TESTED), SARIF 2.1.0 schema adherence, verified finding
 * inclusion vs exclusion, and clean empty-finding fallbacks.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

// Mock DOM and browser environment before importing exporter
let lastCapturedDownload = null;

if (!globalThis.URL) {
  globalThis.URL = {};
}
globalThis.URL.createObjectURL = (blob) => {
  lastCapturedDownload = { blob, filename: null };
  return 'blob:mock-url-123';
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

// Import client-side report generation utilities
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

// Sample test fixtures
const mockRun = {
  id: 'run-prod-88776655',
  status: 'COMPLETED',
  current_phase: 'COMPLETED',
  progress_percent: 100,
  findings_count: 1,
  started_at: '2026-10-12T10:00:00Z',
  completed_at: '2026-10-12T10:05:00Z',
  created_by: 'security-lead@example.com',
  options: { scan_depth: 'deep' },
  surface_map: {
    endpoints: {
      '/api/v1/users/{id}': {
        method: 'GET',
        path: '/api/v1/users/{id}',
        category: 'user_management',
        path_params: ['id'],
        discovered_roles: ['user', 'admin'],
      },
      '/api/v1/admin/export': {
        method: 'POST',
        path: '/api/v1/admin/export',
        category: 'administration',
        path_params: [],
        discovered_roles: ['admin'],
      },
    },
  },
};

const mockOwaspMatrix = [
  {
    category_code: 'API1:2023',
    title: 'Broken Object Level Authorization (BOLA)',
    tests_count: 5,
    findings_count: 1,
    status: 'VULNERABLE',
  },
  {
    category_code: 'API2:2023',
    title: 'Broken Authentication',
    tests_count: 4,
    findings_count: 0,
    status: 'SECURE',
  },
  {
    category_code: 'API3:2023',
    title: 'Broken Object Property Level Authorization',
    tests_count: 3,
    findings_count: 0,
    status: 'INCONCLUSIVE',
  },
  {
    category_code: 'API4:2023',
    title: 'Unrestricted Resource Consumption',
    tests_count: 2,
    findings_count: 0,
    status: 'ERROR',
  },
  {
    category_code: 'API5:2023',
    title: 'Broken Function Level Authorization (BFLA)',
    tests_count: 0,
    findings_count: 0,
    status: 'NOT_TESTED',
  },
];

const mockFinding = {
  id: 'fnd_bola_001',
  title: 'Broken Object-Level Authorization (BOLA)',
  severity: 'high',
  method: 'GET',
  endpoint: '/api/v1/users/user_victim_123',
  owasp_category: 'API1:2023',
  cvss: 8.5,
  impact: 'Attacker can exfiltrate arbitrary user profiles across tenant boundary.',
  remediation: 'Validate object owner against authenticated session tenant ID.',
  curl_poc: 'curl -H "Authorization: Bearer attacker_token" https://target.internal/api/v1/users/user_victim_123',
  evidence: 'HTTP 200 returned victim PII',
};

const mockAuditReport = {
  report_id: 'rpt-88776655',
  overall_risk_grade: 'D',
  max_severity: 'high',
  owasp_matrix: mockOwaspMatrix,
  remediation_summary: [
    'Enforce tenant ownership validation on /api/v1/users/{id}',
  ],
  coverage: {
    coverage_percent: 75.0,
    security_relevant_endpoints: 4,
    total_endpoints: 6,
  },
  roles_tested: ['user_attacker', 'user_victim', 'admin'],
  findings: [mockFinding],
  test_executions: [
    {
      test_id: 'test_exec_001',
      test_type: 'bola',
      method: 'GET',
      endpoint: '/api/v1/users/user_victim_123',
      role_tested: 'user_attacker',
      status: 'VERIFIED',
      execution_time_ms: 120,
    },
    {
      test_id: 'test_exec_002',
      test_type: 'auth_session',
      method: 'GET',
      endpoint: '/api/v1/profile',
      role_tested: 'unauthenticated',
      status: 'SECURE',
      execution_time_ms: 45,
    },
    {
      test_id: 'test_exec_003',
      test_type: 'bopla',
      method: 'PATCH',
      endpoint: '/api/v1/users/me',
      role_tested: 'user_attacker',
      status: 'INCONCLUSIVE',
      execution_time_ms: 210,
    },
  ],
};

const mockLogs = [
  {
    id: 'log-1',
    log_type: 'step',
    phase: 'MAPPING',
    message: 'Discovered attack surface routes',
  },
  {
    id: 'log-2',
    log_type: 'finding_poc',
    phase: 'TESTING',
    message: 'BOLA verified on /api/v1/users/user_victim_123',
  },
];

test('Frontend Report Exporter Suite: Executive Markdown, Raw JSON, and SARIF v2.1.0', async (t) => {
  await t.test('1. exportAssessmentJson: Preserves full fidelity of all 5 OWASP statuses, coverage, and findings', async () => {
    lastCapturedDownload = null;
    exportAssessmentJson(mockRun, mockLogs, 'target.internal', mockAuditReport, mockAuditReport.test_executions);

    const payload = await getCapturedPayload();
    assert.ok(payload, 'Download should be triggered');
    assert.equal(payload.filename, 'ptk_pentest_target_internal_88776655.json');
    assert.equal(payload.mimeType, 'application/json');

    const json = JSON.parse(payload.text);
    assert.equal(json.metadata.target_host, 'target.internal');
    assert.equal(json.metadata.generator, 'PenToolKit Autonomous AI PenTest Engine v2.0');
    assert.equal(json.run.id, 'run-prod-88776655');
    assert.equal(json.run.status, 'COMPLETED');

    // Verify all 5 OWASP compliance matrix statuses are intact
    assert.equal(json.audit_summary.owasp_matrix.length, 5);
    const statuses = json.audit_summary.owasp_matrix.map((cat) => cat.status);
    assert.deepEqual(statuses, ['VULNERABLE', 'SECURE', 'INCONCLUSIVE', 'ERROR', 'NOT_TESTED']);

    // Coverage & Telemetry
    assert.equal(json.coverage.coverage_percent, 75.0);
    assert.equal(json.coverage.security_relevant_endpoints, 4);
    assert.equal(json.test_executions.length, 3);
    assert.equal(json.verified_pocs.length, 1);
    assert.equal(json.verified_pocs[0].log_type, 'finding_poc');
  });

  await t.test('2. exportExecutiveMarkdown: Renders all 5 OWASP compliance icons and verified findings', async () => {
    lastCapturedDownload = null;
    exportExecutiveMarkdown(
      mockRun,
      mockLogs,
      'target.internal',
      mockAuditReport,
      mockAuditReport.test_executions,
      mockAuditReport.findings
    );

    const payload = await getCapturedPayload();
    assert.ok(payload, 'Markdown download should be triggered');
    assert.equal(payload.filename, 'ptk_executive_report_target_internal_88776655.md');
    assert.equal(payload.mimeType, 'text/markdown');

    const md = payload.text;

    // Header & Summary
    assert.match(md, /# Executive Security Assessment Report/);
    assert.match(md, /\*\*Target Host:\*\* `target\.internal`/);
    assert.match(md, /Grade D \(High Risk\)/);

    // OWASP API Security Matrix Icons for all 5 statuses
    assert.match(md, /\| \*\*API1:2023\*\* \| .+ \| ❌ VULNERABLE \|/);
    assert.match(md, /\| \*\*API2:2023\*\* \| .+ \| ✅ SECURE \|/);
    assert.match(md, /\| \*\*API3:2023\*\* \| .+ \| ⚠️ INCONCLUSIVE \|/);
    assert.match(md, /\| \*\*API4:2023\*\* \| .+ \| ⚠️ ERROR \|/);
    assert.match(md, /\| \*\*API5:2023\*\* \| .+ \| ⚪ NOT TESTED \|/);

    // Section 3: Detected Findings & PoCs
    assert.match(md, /## 3\. Detected Findings & Exploits \(Proof-of-Concept\)/);
    assert.match(md, /### 1\. \[HIGH\] Broken Object-Level Authorization \(BOLA\)/);
    assert.match(md, /\* \*\*Endpoint:\*\* `GET \/api\/v1\/users\/user_victim_123`/);
    assert.match(md, /\* \*\*CVSS (?:3\.1 )?Score:\*\* 8\.5/);
    // Credentials in a proof-of-concept are masked before they leave the browser.
    assert.match(md, /curl -H "Authorization: \*\*\*"/);
    assert.doesNotMatch(md, /attacker_token/);

    // Section 4: Test Registry Audit Trail
    assert.match(md, /\| `test_exec_001` \| BOLA \| `GET \/api\/v1\/users\/user_victim_123` \| user_attacker \| \*\*VERIFIED\*\* \| 120ms \|/);
    assert.match(md, /\| `test_exec_002` \| AUTH_SESSION \| `GET \/api\/v1\/profile` \| unauthenticated \| \*\*SECURE\*\* \| 45ms \|/);
    assert.match(md, /\| `test_exec_003` \| BOPLA \| `PATCH \/api\/v1\/users\/me` \| user_attacker \| \*\*INCONCLUSIVE\*\* \| 210ms \|/);
  });

  await t.test('3. exportExecutiveMarkdown: Clean posture fallback when no findings exist', async () => {
    lastCapturedDownload = null;
    const cleanAuditReport = {
      ...mockAuditReport,
      overall_risk_grade: 'A',
      findings: [],
    };

    exportExecutiveMarkdown(
      mockRun,
      [], // no poc logs
      'safe.internal',
      cleanAuditReport,
      mockAuditReport.test_executions,
      []
    );

    const payload = await getCapturedPayload();
    assert.ok(payload);
    const md = payload.text;

    assert.match(md, /Grade A \(Clean \/ Properly Restricted\)/);
    assert.match(md, /No findings were detected in the tested scope\./);
    assert.match(md, /does not prove the target is free of issues/);
    assert.doesNotMatch(md, /### 1\. \[/);
  });

  await t.test('3b. exportExecutiveMarkdown: No grade is exported for FAILED or CANCELLED runs', async () => {
    for (const status of ['FAILED', 'CANCELLED', 'ATTACK_PLANNING']) {
      lastCapturedDownload = null;
      exportExecutiveMarkdown({ ...mockRun, status }, [], 'x.internal', { ...mockAuditReport, overall_risk_grade: 'A' }, [], []);
      const { text } = await getCapturedPayload();
      assert.doesNotMatch(text, /Grade [A-F]/);
      assert.match(text, /Not graded/);
    }
  });

  await t.test('3c. exportExecutiveMarkdown: No CVSS, impact or remediation is invented for a sparse finding', async () => {
    lastCapturedDownload = null;
    const sparse = { id: 'f', title: 'Sparse finding', severity: 'critical', endpoint: null, method: null, cvss: null, status: 'open' };
    exportExecutiveMarkdown(mockRun, [], 'x.internal', { ...mockAuditReport, findings: [sparse] }, [], [sparse]);
    const { text } = await getCapturedPayload();
    assert.match(text, /### 1\. \[CRITICAL\] Sparse finding/);
    assert.doesNotMatch(text, /CVSS/);
    assert.doesNotMatch(text, /\*\*Impact:\*\*/);
    assert.doesNotMatch(text, /\*\*Remediation Guidance:\*\*/);
    assert.doesNotMatch(text, /9\.8/);
  });

  await t.test('4. exportSarifReport: Strict SARIF 2.1.0 compliance and finding scoping', async () => {
    lastCapturedDownload = null;
    exportSarifReport(
      mockRun,
      mockLogs,
      'https://target.internal',
      mockAuditReport,
      mockAuditReport.findings
    );

    const payload = await getCapturedPayload();
    assert.ok(payload, 'SARIF download should be triggered');
    assert.equal(payload.filename, 'ptk_sarif_https___target_internal_88776655.sarif');
    assert.equal(payload.mimeType, 'application/json');

    const sarif = JSON.parse(payload.text);

    // SARIF 2.1.0 Schema assertions
    assert.equal(sarif.$schema, 'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json');
    assert.equal(sarif.version, '2.1.0');
    assert.equal(sarif.runs.length, 1);

    const run = sarif.runs[0];
    assert.equal(run.tool.driver.name, 'PenToolkit Autonomous PenTest Engine');
    assert.equal(run.tool.driver.version, '2.0.0');

    // Rule definitions (dynamically derived per finding / testId)
    const expectedRuleId = 'PTK-BROKEN-OBJECT-LEVEL-AUTHORIZATION-BOLA';
    const ruleIds = run.tool.driver.rules.map((r) => r.id);
    assert.deepEqual(ruleIds, [expectedRuleId]);
    assert.equal(run.tool.driver.rules[0].defaultConfiguration.level, 'error');
    assert.equal(run.tool.driver.rules[0].properties['security-severity'], '8.5');

    // Results mapping: exactly 1 finding
    assert.equal(run.results.length, 1);
    const res = run.results[0];
    assert.equal(res.ruleId, expectedRuleId);
    assert.equal(res.level, 'error'); // High severity maps to error
    assert.equal(res.message.text, 'Broken Object-Level Authorization (BOLA). Evidence: GET /api/v1/users/user_victim_123.');
    assert.equal(res.locations[0].physicalLocation.artifactLocation.uri, 'https://target.internal/api/v1/users/user_victim_123');
    assert.equal(res.properties.cvss, 8.5);
    assert.equal(res.properties['security-severity'], '8.5');
    assert.equal(res.properties.owasp, 'API1:2023');
    assert.equal(res.properties.owasp_api_2023, 'API1:2023');

    // Guardrail: non-finding compliance categories (SECURE, INCONCLUSIVE, ERROR) are NEVER added to results
    const nonFindingResults = run.results.filter((r) => r.properties.owasp === 'API2:2023' || r.properties.owasp === 'API3:2023');
    assert.equal(nonFindingResults.length, 0);
  });

  await t.test('5. exportSarifReport: Clean run produces empty results array without throwing', async () => {
    lastCapturedDownload = null;
    const cleanAuditReport = {
      ...mockAuditReport,
      findings: [],
    };

    exportSarifReport(mockRun, [], 'https://safe.internal', cleanAuditReport, []);

    const payload = await getCapturedPayload();
    assert.ok(payload);
    const sarif = JSON.parse(payload.text);

    assert.equal(sarif.runs[0].results.length, 0);
  });

  await t.test('6. exportAssessmentJson & exportExecutiveMarkdown: incomplete v2 run includes ep_test_results, outcome, and honest remediation', async () => {
    lastCapturedDownload = null;
    const incompleteRun = {
      ...mockRun,
      id: 'arun_v2_incomplete_1',
      status: 'COMPLETED',
      current_phase: 'Completed (incomplete)',
      findings_count: 0,
      ep_test_results: {
        version: 'v1',
        results: [
          { step_id: 's1', test_id: 'bola_cross_user', status: 'inconclusive_auth_rejected', reason: 'role rejected 401' },
        ],
      },
      final_report: {
        coverage: {
          outcome: 'incomplete',
          reason: 'authentication_rejected',
          message: 'Tests inconclusive: authentication rejected',
          counts: { inconclusive_auth_rejected: 1, conclusive: 0, skipped: 0, blocked: 0 },
          clean: false,
        },
      },
    };
    const incompleteAudit = {
      ...mockAuditReport,
      overall_risk_grade: 'A',
      max_severity: 'none',
      findings_count: 0,
      findings: [],
      test_executions: [],
      coverage: {
        ...mockAuditReport.coverage,
        tests_planned: 1,
        tests_executed: 1,
        outcome: 'incomplete',
        reason: 'authentication_rejected',
        message: 'Tests inconclusive: authentication rejected',
        inconclusive_count: 1,
        clean: false,
      },
      remediation_summary: [
        'Maintain existing access control filters and schedule regular automated assessments to guard against authorization regressions.',
      ],
    };

    exportAssessmentJson(incompleteRun, [], 'labs.example.com', incompleteAudit, [], []);
    const jsonPayload = await getCapturedPayload();
    const exported = JSON.parse(jsonPayload.text);

    assert.equal(exported.ep_test_results.results.length, 1);
    assert.equal(exported.coverage.outcome, 'incomplete');
    assert.equal(exported.coverage.reason, 'authentication_rejected');
    assert.equal(exported.coverage.inconclusive_count, 1);
    assert.equal(exported.audit_summary.overall_risk_grade, null);
    assert.ok(exported.audit_summary.remediation_summary.every((s) => !s.includes('Maintain existing access control filters')));
    assert.ok(exported.audit_summary.remediation_summary.some((s) => s.toLowerCase().includes('incomplete')));

    lastCapturedDownload = null;
    exportExecutiveMarkdown(incompleteRun, [], 'labs.example.com', incompleteAudit, [], []);
    const mdPayload = await getCapturedPayload();
    assert.doesNotMatch(mdPayload.text, /Grade A \(Clean/);
    assert.match(mdPayload.text, /incomplete/i);
  });

  await t.test('7. exportAssessmentJson & exportExecutiveMarkdown: v2 ep_findings fallback prevents grade A and includes findings', async () => {
    lastCapturedDownload = null;
    const v2RunWithFindings = {
      ...mockRun,
      id: 'arun_v2_fnd_1',
      status: 'COMPLETED',
      current_phase: 'Completed',
      findings_count: 1,
      ep_findings: {
        version: 'v1',
        findings: [
          {
            finding_id: 'F-S10-T-PRIVESC-VERTICAL',
            step_id: 'S10',
            test_id: 'T-PRIVESC-VERTICAL',
            severity: 'high',
            title: 'Admin endpoint accessible to a low-privilege role',
            owasp: 'A01:2021-Broken Access Control',
            description: 'Admin endpoint accessible to partner',
            evidence: { method: 'GET', path: '/api/admin/users', status_code: 200, role: 'partner' },
            verified: true,
          },
        ],
      },
    };
    const staleAudit = {
      ...mockAuditReport,
      overall_risk_grade: 'A',
      findings_count: 0,
      findings: [],
      remediation_summary: [
        'Maintain existing access control filters and schedule regular automated assessments to guard against authorization regressions.',
      ],
    };

    exportAssessmentJson(v2RunWithFindings, [], 'labs.example.com', staleAudit, [], []);
    const jsonPayload = await getCapturedPayload();
    const exported = JSON.parse(jsonPayload.text);

    assert.equal(exported.findings.length, 1);
    assert.equal(exported.findings[0].title, 'Admin endpoint accessible to a low-privilege role');
    assert.equal(exported.audit_summary.overall_risk_grade, 'D');
    assert.ok(exported.audit_summary.remediation_summary.every((s) => !s.includes('Maintain existing access control filters')));
  });

  await t.test('8. Classic/v1 clean report export remains unchanged', async () => {
    lastCapturedDownload = null;
    const classicRun = {
      ...mockRun,
      ep_findings: null,
      ep_test_results: null,
      final_report: {
        ...mockRun.final_report,
        coverage: undefined,
      },
    };
    const classicAudit = {
      ...mockAuditReport,
      overall_risk_grade: 'A',
      findings_count: 0,
      findings: [],
      remediation_summary: [
        'Maintain existing access control filters and schedule regular automated assessments to guard against authorization regressions.',
      ],
    };

    exportAssessmentJson(classicRun, [], 'classic.internal', classicAudit, [], []);
    const payload = await getCapturedPayload();
    const exported = JSON.parse(payload.text);

    assert.equal(exported.audit_summary.overall_risk_grade, 'A');
    assert.equal(exported.findings.length, 0);
    assert.equal(exported.coverage.coverage_percent, 75.0);
    assert.deepEqual(exported.audit_summary.remediation_summary, classicAudit.remediation_summary);
  });
});
