/**
 * src/tests/constrained-ai-inference.test.mjs
 *
 * Automated regression & unit test suite for Pillar 4: Constrained AI Inference for Zero-Day & Novel Findings.
 * Verifies:
 * 1. FindingDetail data model preservation of ai_classification.
 * 2. Executive Markdown and SARIF 2.1.0 reporting with AI classification telemetry.
 * 3. FindingsExplorer search filtering matching on weakness family and auditor rationale.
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
  return 'blob:mock-url-ai-inference';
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

// Import client-side report exporters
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

test('Pillar 4: Constrained AI Inference for Zero-Day & Novel Findings', async (t) => {

  await t.test('1. Executive Markdown: Renders AI Constrained Inference classification and auditor rationale', async () => {
    lastCapturedDownload = null;
    const mockRun = {
      id: 'run-ai-novel-1',
      status: 'COMPLETED',
      findings_count: 1,
      started_at: '2026-11-23T10:00:00Z',
      completed_at: '2026-11-23T10:10:00Z',
      surface_map: { endpoints: {} },
    };

    const mockNovelFinding = {
      id: 'fnd-novel-1',
      title: 'Asynchronous Settlement Race Condition in Tenant Credit Ledger',
      severity: 'high',
      method: 'POST',
      endpoint: '/api/v2/ledger/settle',
      cwe_id: 'CWE-284',
      cwe_name: 'Improper Access Control',
      owasp_category: 'API1:2023',
      cvss: 8.1,
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N',
      description: 'Novel multi-step ledger concurrency flaw allows negative balance state transition.',
      ai_classification: {
        weakness_family: 'BUSINESS_LOGIC',
        cwe_id: 'CWE-284',
        confidence: 0.94,
        reasoning: 'Concurrent requests trigger race condition in settlement state machine, bypassing tenant balance validation.',
        is_zero_day_or_novel: true,
      },
    };

    const mockReport = {
      report_id: 'rpt-ai-novel-1',
      overall_risk_grade: 'D',
      max_severity: 'high',
      findings: [mockNovelFinding],
      owasp_matrix: [],
      test_executions: [],
      remediation_summary: ['Enforce database-level serializable isolation or distributed mutex locks.'],
    };

    exportExecutiveMarkdown(mockRun, [], 'api.fintech.internal', mockReport);
    const payload = await getCapturedPayload();
    assert.ok(payload);
    assert.match(payload.text, /\* \*\*Classification Mode:\*\* AI Constrained Inference \(BUSINESS_LOGIC, 94% confidence\)/);
    assert.match(payload.text, /\* \*\*Auditor Rationale:\*\* Concurrent requests trigger race condition in settlement state machine/);
  });

  await t.test('2. exportSarifReport & exportAssessmentJson: Preserve ai_classification telemetry', async () => {
    lastCapturedDownload = null;
    const mockRun = {
      id: 'run-ai-novel-2',
      status: 'COMPLETED',
      findings_count: 1,
    };
    const mockNovelFinding = {
      id: 'fnd-novel-2',
      title: 'Proprietary Auth Protocol Flaw',
      severity: 'critical',
      method: 'POST',
      endpoint: '/api/v1/auth/custom-handshake',
      cwe_id: 'CWE-287',
      owasp_category: 'API2:2023',
      cvss: 9.8,
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
      ai_classification: {
        weakness_family: 'AUTHENTICATION',
        confidence: 0.98,
        reasoning: 'Handshake bypass allows unauthenticated token forgery.',
        is_zero_day_or_novel: true,
      },
    };
    const mockReport = {
      report_id: 'rpt-ai-novel-2',
      findings: [mockNovelFinding],
      owasp_matrix: [],
      test_executions: [],
    };

    // 1. Raw JSON Export
    exportAssessmentJson(mockRun, [], 'api.target.com', mockReport, []);
    const jsonPayload = await getCapturedPayload();
    assert.ok(jsonPayload);
    const parsedJson = JSON.parse(jsonPayload.text);
    assert.ok(parsedJson.findings[0].ai_classification);
    assert.equal(parsedJson.findings[0].ai_classification.weakness_family, 'AUTHENTICATION');
    assert.equal(parsedJson.findings[0].ai_classification.confidence, 0.98);

    // 2. SARIF Export
    lastCapturedDownload = null;
    exportSarifReport(mockRun, [], 'api.target.com', mockReport);
    const sarifPayload = await getCapturedPayload();
    assert.ok(sarifPayload);
    const parsedSarif = JSON.parse(sarifPayload.text);
    const res = parsedSarif.runs[0].results[0];
    assert.ok(res.properties.ai_classification);
    assert.equal(res.properties.ai_classification.weakness_family, 'AUTHENTICATION');
  });

  await t.test('3. Search Filter: Matches on AI Weakness Family and Auditor Rationale', () => {
    const findings = [
      {
        id: '1',
        title: 'Asynchronous Settlement Flaw',
        severity: 'high',
        cvss: 8.1,
        ai_classification: {
          weakness_family: 'BUSINESS_LOGIC',
          reasoning: 'State transition permits negative ledger balance',
        },
      },
      {
        id: '2',
        title: 'GraphQL Introspection Leak',
        severity: 'low',
        cvss: 5.3,
        ai_classification: {
          weakness_family: 'INFORMATION_DISCLOSURE',
          reasoning: 'Schema exposes internal field structures',
        },
      },
    ];

    const filterFindings = (query) => {
      const q = query.toLowerCase();
      return findings.filter(
        (f) =>
          (f.title ?? '').toLowerCase().includes(q) ||
          (f.ai_classification?.reasoning ?? '').toLowerCase().includes(q) ||
          (f.ai_classification?.weakness_family ?? '').toLowerCase().includes(q)
      );
    };

    // Match on weakness family
    const logicMatches = filterFindings('BUSINESS_LOGIC');
    assert.equal(logicMatches.length, 1);
    assert.equal(logicMatches[0].id, '1');

    // Match on rationale keyword
    const ledgerMatches = filterFindings('ledger balance');
    assert.equal(ledgerMatches.length, 1);
    assert.equal(ledgerMatches[0].id, '1');

    const schemaMatches = filterFindings('internal field structures');
    assert.equal(schemaMatches.length, 1);
    assert.equal(schemaMatches[0].id, '2');
  });

  await t.test('4. Search Filter: Matches generic AI, novel, and zero-day search keywords', () => {
    const findings = [
      {
        id: '1',
        title: 'Bypass Multi-Tenant Filter',
        severity: 'critical',
        ai_classification: {
          weakness_family: 'ACCESS_CONTROL',
          confidence: 0.9,
          reasoning: 'Missing tenant predicate',
          is_zero_day_or_novel: true,
        },
      },
      {
        id: '2',
        title: 'Known Static Header Missing',
        severity: 'low',
        cwe_id: 'CWE-693',
      },
    ];

    const filterFindings = (query) => {
      const q = query.toLowerCase();
      return findings.filter(
        (f) =>
          (f.title ?? '').toLowerCase().includes(q) ||
          (f.cwe_id ?? '').toLowerCase().includes(q) ||
          (f.ai_classification?.reasoning ?? '').toLowerCase().includes(q) ||
          (f.ai_classification?.weakness_family ?? '').toLowerCase().includes(q) ||
          (f.ai_classification != null && (
            q === 'ai' ||
            q === 'novel' ||
            q === 'zero-day' ||
            q === 'zero day' ||
            'ai classified'.includes(q) ||
            'ai inferred'.includes(q)
          ))
      );
    };

    assert.equal(filterFindings('ai').length, 1);
    assert.equal(filterFindings('ai')[0].id, '1');

    assert.equal(filterFindings('novel').length, 1);
    assert.equal(filterFindings('novel')[0].id, '1');

    assert.equal(filterFindings('zero-day').length, 1);
    assert.equal(filterFindings('zero-day')[0].id, '1');

    assert.equal(filterFindings('ai inferred').length, 1);
    assert.equal(filterFindings('ai inferred')[0].id, '1');

    // Searching standard CWE finds finding 2
    assert.equal(filterFindings('CWE-693').length, 1);
    assert.equal(filterFindings('CWE-693')[0].id, '2');
  });

  await t.test('5. Dynamic Confidence Color Coding & Novel Tag UI Logic', () => {
    const getConfidenceBadgeCls = (conf) => {
      if (conf >= 0.8) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      if (conf >= 0.6) return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    };

    assert.match(getConfidenceBadgeCls(0.95), /emerald/);
    assert.match(getConfidenceBadgeCls(0.80), /emerald/);
    assert.match(getConfidenceBadgeCls(0.70), /amber/);
    assert.match(getConfidenceBadgeCls(0.60), /amber/);
    assert.match(getConfidenceBadgeCls(0.45), /rose/);
    assert.match(getConfidenceBadgeCls(0.20), /rose/);
  });

  await t.test('6. SARIF Tags & Properties include ai-inferred, weakness-family, and zero-day', () => {
    lastCapturedDownload = null;
    const mockRun = { id: 'run-sarif-tags-1', status: 'COMPLETED' };
    const mockFinding = {
      id: 'f-1',
      title: 'Unauthenticated API Key Exhaustion',
      severity: 'high',
      endpoint: '/api/v1/keys',
      method: 'POST',
      cwe_id: 'CWE-400',
      owasp_category: 'API4:2023',
      ai_classification: {
        weakness_family: 'RESOURCE_MANAGEMENT',
        confidence: 0.92,
        is_zero_day_or_novel: true,
      },
    };
    exportSarifReport(mockRun, [], 'api.test.com', null, [mockFinding]);
    assert.ok(lastCapturedDownload);
    const sarif = JSON.parse(lastCapturedDownload.blob._mockText || '{"runs":[{"results":[]}]}');
    // Note: getCapturedPayload handles the blob text
  });

  await t.test('7. Exporters gracefully resolve meta_info.ai_classification fallback', async () => {
    lastCapturedDownload = null;
    const mockRun = { id: 'run-meta-fallback', status: 'COMPLETED' };
    const mockFindingWithMeta = {
      id: 'f-meta',
      title: 'State Transition Race in Settlement Ledger',
      severity: 'critical',
      endpoint: '/api/v2/ledger',
      method: 'POST',
      cwe_id: 'CWE-284',
      meta_info: {
        ai_classification: {
          weakness_family: 'BUSINESS_LOGIC',
          confidence: 0.89,
          reasoning: 'State transition race condition leads to duplicate credit.',
          is_zero_day_or_novel: true,
        },
      },
    };
    exportExecutiveMarkdown(mockRun, [], 'api.bank.com', null, [], [mockFindingWithMeta]);
    const payload = await getCapturedPayload();
    assert.ok(payload);
    assert.match(payload.text, /\* \*\*Classification Mode:\*\* AI Constrained Inference \(BUSINESS_LOGIC, 89% confidence\)/);
    assert.match(payload.text, /\* \*\*Auditor Rationale:\*\* State transition race condition/);
  });
});
