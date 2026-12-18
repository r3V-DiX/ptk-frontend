/**
 * src/tests/finding-contract-consistency.test.mjs
 *
 * Golden contract consistency test:
 * One golden finding set (ai_loop, engine, deterministic, INCONCLUSIVE, raw B1)
 * asserted across UI mapper, JSON export, Markdown export, and SARIF v2.1.0.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

if (typeof globalThis.Blob === 'undefined') {
  globalThis.Blob = class MockBlob {
    constructor(parts, opts) {
      this.parts = parts;
      this.type = opts?.type || '';
    }
    async text() {
      return this.parts.join('');
    }
  };
}
if (typeof globalThis.URL === 'undefined') globalThis.URL = {};
globalThis.URL.createObjectURL = () => 'blob:mock';
globalThis.URL.revokeObjectURL = () => {};
globalThis.document = {
  body: { appendChild: () => {}, removeChild: () => {} },
  createElement: () => ({ href: '', download: '', click: () => {} }),
};

const originalCreate = globalThis.URL.createObjectURL;
const captureDownload = () => {
  let captured = null;
  globalThis.URL.createObjectURL = (blob) => {
    captured = { blob };
    return 'blob:mock';
  };
  globalThis.document.createElement = () => ({
    href: '',
    download: '',
    click: () => {},
    setAttribute: () => {},
  });
  return async () => {
    globalThis.URL.createObjectURL = originalCreate;
    if (!captured) return null;
    const text = await captured.blob.text();
    return text;
  };
};

const { mapAiLoopFinding, mapApiFinding } = await import('../features/ai-pentest/utils/finding-mapper.ts');
const { exportAssessmentJson, exportExecutiveMarkdown, exportSarifReport } = await import(
  '../features/ai-pentest/utils/report-exporter.ts'
);

const GOLDEN_FINDINGS = [
  {
    id: 'f-ai-confirmed',
    scan_id: 'scan-golden',
    test_id: 'T-AI-BOLA',
    source: 'ai_loop',
    hypothesis_id: 'hyp-01',
    title: 'Cross-tenant order modification via IDOR',
    severity: 'high',
    status: 'open',
    tool: 'pentest_agent',
    description: 'User B modified User A order.',
    evidence: null,
    meta_info: null,
    created_at: '2026-06-01T10:00:00Z',
    cwe_id: 'CWE-639',
    owasp_category: 'API1:2023',
    endpoint: '/api/orders/101',
    method: 'PATCH',
    role: 'user_b',
    curl_poc: null,
    cvss: {
      score: 8.1,
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N',
      basis: 'Cross-tenant write without ownership check',
    },
    control: { status_code: 403, structure_hash: 'json:err:403', summary: 'Owner baseline denied', matched: false },
    observation: {
      status_code: 200,
      structure_hash: 'json:order:200',
      summary: 'Order updated by user_b',
      matched_fields: ['order_id', 'status'],
      matched: true,
    },
    predicate: { name: 'cross_tenant_write', matched: true },
    llm_verdict: 'supported',
    retest: { performed: true, same_result: true, status_code: 200 },
    verification_status: 'CONFIRMED',
    verified: true,
  },
  {
    id: 'f-engine-1',
    scan_id: 'scan-golden',
    test_id: 'T-BOLA-READ',
    source: 'engine',
    title: 'Unauthenticated profile read',
    severity: 'medium',
    status: 'open',
    tool: 'pentest_agent',
    description: 'Profile returned to anon.',
    evidence: null,
    meta_info: null,
    created_at: '2026-06-01T10:01:00Z',
    cwe_id: 'CWE-284',
    owasp_category: 'API1:2023',
    endpoint: '/api/profile/1',
    method: 'GET',
    curl_poc: null,
    cvss: 6.5,
    cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
    control: { status_code: 401, matched: false },
    observation: { status_code: 200, matched: true },
    retest: { performed: true, same_result: true, status_code: 200 },
    verification_status: 'CONFIRMED',
    verified: true,
  },
  {
    id: 'f-det-low',
    scan_id: 'scan-golden',
    test_id: 'T-HDR-CACHE',
    source: 'deterministic',
    title: 'Missing Cache-Control on token endpoint',
    severity: 'low',
    status: 'open',
    tool: 'pentest_agent',
    description: 'Cache-Control header absent.',
    evidence: null,
    meta_info: null,
    created_at: '2026-06-01T10:02:00Z',
    cwe_id: 'CWE-525',
    owasp_category: 'API8:2023',
    endpoint: '/api/auth/token',
    method: 'GET',
    curl_poc: null,
    cvss: 3.1,
    cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:N/A:N',
    retest: { performed: true, same_result: true, status_code: 200 },
    verification_status: 'CONFIRMED',
    verified: true,
  },
  {
    id: 'f-inconclusive',
    scan_id: 'scan-golden',
    test_id: 'T-RATE-LIMIT',
    source: 'engine',
    title: 'Possible missing rate limit',
    severity: 'medium',
    status: 'open',
    tool: 'pentest_agent',
    description: 'Flaky 429 on re-test.',
    evidence: null,
    meta_info: null,
    created_at: '2026-06-01T10:03:00Z',
    cwe_id: 'CWE-770',
    owasp_category: 'API4:2023',
    endpoint: '/api/login',
    method: 'POST',
    curl_poc: null,
    cvss: 5.3,
    cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:L',
    retest: { performed: true, same_result: false, status_code: 429 },
    verification_status: 'INCONCLUSIVE',
    verified: false,
  },
  {
    id: 'f-ai-detected',
    scan_id: 'scan-golden',
    test_id: 'T-AI-BOLA-2',
    source: 'ai_loop',
    hypothesis_id: 'hyp-02',
    title: 'Potential BOLA on invoice export',
    severity: 'high',
    status: 'open',
    tool: 'pentest_agent',
    description: 'Needs manual confirmation.',
    evidence: null,
    meta_info: null,
    created_at: '2026-06-01T10:04:00Z',
    cwe_id: 'CWE-639',
    owasp_category: 'API1:2023',
    endpoint: '/api/invoices/5',
    method: 'GET',
    role: 'user_b',
    curl_poc: null,
    cvss: 6.5,
    cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
    predicate: { name: 'role_boundary_read', matched: true },
    llm_verdict: 'supported',
    verification_status: 'DETECTED',
    verified: false,
  },
];

const GOLDEN_RUN = {
  id: 'arun_golden_00000001',
  status: 'COMPLETED',
  current_phase: 'Completed',
  progress_percent: 100,
  findings_count: GOLDEN_FINDINGS.length,
  started_at: '2026-06-01T09:55:00Z',
  completed_at: '2026-06-01T10:05:00Z',
  ep_test_results: {
    version: 'v1',
    endpoint: { id: 'ep1', key: 'GET /api/orders/101', method: 'GET', path: '/api/orders/101', host: 'api.test', category: 'orders' },
    results: [],
    stopped_reason: null,
    ai_loop: {
      status: 'fallback',
      fallback_reason: 'COST_CAP',
      max_steps: 5,
      cost_usd: 0.0425,
      input_tokens: 1200,
      output_tokens: 450,
      steps: [{ n: 1, outcome: 'finding', finding_id: 'f-ai-confirmed' }],
    },
  },
};

const GOLDEN_AUDIT = {
  report_id: 'rpt-golden-1',
  overall_risk_grade: 'D',
  max_severity: 'high',
  active_standard: 'api_2023',
  owasp_matrix: [],
  test_executions: [],
  findings: GOLDEN_FINDINGS,
  coverage: {
    agent_run_id: GOLDEN_RUN.id,
    total_discovered_endpoints: 10,
    security_relevant_endpoints: 8,
    tests_planned: 12,
    tests_executed: 12,
    candidates_count: 5,
    verified_count: 3,
    untested_count: 0,
    coverage_percent: 91.7,
    category_coverage: {},
    outcome: 'complete',
    reason: 'all_planned_executed',
    endpoint_coverage_percent: 100,
    role_coverage_percent: 100,
    owasp_coverage_percent: 80,
  },
  roles_tested: ['user_a', 'user_b'],
  remediation_summary: ['Fix authorization checks on /api/orders/101.'],
};

test('Golden contract consistency across UI mapper, JSON, Markdown, and SARIF', async () => {
  const uiFindings = GOLDEN_FINDINGS.map(mapApiFinding);

  const readJson = captureDownload();
  exportAssessmentJson(GOLDEN_RUN, [], 'api.test', GOLDEN_AUDIT, []);
  const json = JSON.parse(await readJson());

  const readMd = captureDownload();
  exportExecutiveMarkdown(GOLDEN_RUN, [], 'api.test', GOLDEN_AUDIT, []);
  const md = await readMd();

  const readSarif = captureDownload();
  exportSarifReport(GOLDEN_RUN, [], 'api.test', GOLDEN_AUDIT);
  const sarif = JSON.parse(await readSarif());
  const sarifResults = sarif.runs[0].results;

  // Identical counts across all 4 representations
  assert.equal(uiFindings.length, 5);
  assert.equal(json.findings.length, 5);
  assert.equal(sarifResults.length, 5);

  // Check each golden finding has identical severity, score, vector, and verification_status
  for (const ui of uiFindings) {
    const j = json.findings.find((x) => x.id === ui.id);
    assert.ok(j, `JSON missing ${ui.id}`);
    assert.equal(j.severity, ui.severity);
    assert.equal(j.cvss, ui.cvss);
    assert.equal(j.cvss_vector, ui.cvss_vector);
    assert.equal(j.verification_status, ui.verification_status);
    assert.equal(j.verified, ui.verified);

    const s = sarifResults.find((r) => r.partialFingerprints.testId === ui.test_id);
    assert.ok(s, `SARIF missing ${ui.test_id}`);
    assert.equal(s.properties.severity, ui.severity);
    assert.equal(s.properties.cvss, ui.cvss);
    assert.equal(s.properties.cvss_vector, ui.cvss_vector);
    assert.equal(s.properties.verification_status, ui.verification_status);

    // Markdown includes title, score, vector, and verification_status
    assert.ok(md.includes(ui.title), `MD missing title ${ui.title}`);
    assert.ok(md.includes(ui.cvss.toFixed(1)), `MD missing score ${ui.cvss}`);
    assert.ok(md.includes(ui.cvss_vector), `MD missing vector ${ui.cvss_vector}`);
    assert.ok(md.includes(ui.verification_status), `MD missing status ${ui.verification_status}`);
  }

  // SARIF level bands: >=7 error, >=4 warning, else note
  const byTestId = Object.fromEntries(sarifResults.map((r) => [r.partialFingerprints.testId, r]));
  assert.equal(byTestId['T-AI-BOLA'].level, 'error');      // CVSS 8.1
  assert.equal(byTestId['T-BOLA-READ'].level, 'warning');  // CVSS 6.5
  assert.equal(byTestId['T-RATE-LIMIT'].level, 'warning'); // CVSS 5.3
  assert.equal(byTestId['T-HDR-CACHE'].level, 'note');     // CVSS 3.1

  // JSON & Markdown include ai_loop summary and coverage states
  assert.equal(json.ai_loop.status, 'fallback');
  assert.equal(json.ai_loop.fallback_reason, 'COST_CAP');
  assert.equal(json.ai_loop.steps_count, 1);
  assert.equal(json.ai_loop.cost_usd, 0.0425);
  assert.equal(json.coverage.outcome, 'complete');
  assert.equal(json.coverage.reason, 'all_planned_executed');

  assert.match(md, /AI Hypothesis Loop/);
  assert.match(md, /`fallback` \(fallback: `COST_CAP`\)/);
  assert.match(md, /1 \/ 5/);
  assert.match(md, /\$0\.0425/);
  assert.match(md, /complete \(all_planned_executed\)/);
});

test('Raw B1 AI-loop finding and legacy findings map safely without fake verified', () => {
  const rawB1 = mapAiLoopFinding({
    id: 'ai-b1-1',
    test_id: 'T-AI-IDOR',
    source: 'ai_loop',
    hypothesis_id: 'hyp-99',
    endpoint: '/api/items/9',
    method: 'GET',
    role: 'user_b',
    request: { method: 'GET', path: '/api/items/9', params: { id: '9' }, role: 'user_b' },
    control: { status_code: 403, structure_hash: 'empty:403', summary: 'Denied' },
    observation: { status_code: 200, structure_hash: 'json:item', summary: 'Returned item', matched_fields: ['email'] },
    predicate: { name: 'idor_read', matched: true },
    llm_verdict: 'supported',
    severity: null,
    cvss: null,
    verification_status: 'DETECTED',
  });
  assert.equal(rawB1.source, 'ai_loop');
  assert.equal(rawB1.cvss, null);
  assert.equal(rawB1.verification_status, 'DETECTED');
  assert.equal(rawB1.verified, false);
  assert.deepEqual(rawB1.predicate, { name: 'idor_read', matched: true });
  assert.equal(rawB1.llm_verdict, 'supported');

  const legacy = mapApiFinding({
    id: 'legacy-1',
    scan_id: null,
    title: 'Legacy finding',
    severity: 'high',
    status: 'open',
    tool: 'pentest_agent',
    description: null,
    evidence: 'plain evidence',
    meta_info: null,
    created_at: null,
    cwe_id: null,
    owasp_category: null,
    cvss: null,
    endpoint: '/legacy',
    method: 'GET',
    curl_poc: null,
  });
  assert.equal(legacy.verification_status, 'DETECTED');
  assert.equal(legacy.verified, false);
});
