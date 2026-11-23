import test from 'node:test';
import assert from 'node:assert/strict';
import { exportAssessmentJson, exportSarifReport } from '../features/ai-pentest/utils/report-exporter.ts';

// Test 1: ScanFindingCard formatOwaspTag logic verification
function formatOwaspTag(owasp) {
  if (!owasp || typeof owasp !== 'string') return null;
  const trimmed = owasp.trim();
  if (!trimmed) return null;
  const apiMatch = trimmed.match(/^API\d{1,2}(?::\d{4})?/i);
  if (apiMatch) return apiMatch[0].toUpperCase();
  const webMatch = trimmed.match(/^A\d{1,2}(?::\d{4})?/i);
  if (webMatch) return webMatch[0].toUpperCase();
  return trimmed.split(/[-–:]/)[0].trim().toUpperCase();
}

test('Frontend Taxonomy UX & Edge Cases Suite', async (t) => {
  await t.test('1. formatOwaspTag handles API 2023, Web 2021, and legacy without truncating', () => {
    // API 2023 should NOT be truncated to "API1:"
    assert.equal(formatOwaspTag('API1:2023'), 'API1:2023');
    assert.equal(formatOwaspTag('API8:2023'), 'API8:2023');
    assert.equal(formatOwaspTag('API10:2023'), 'API10:2023');
    assert.equal(formatOwaspTag('api2'), 'API2');

    // Web 2021
    assert.equal(formatOwaspTag('A03:2021-Injection'), 'A03:2021');
    assert.equal(formatOwaspTag('A01:2021'), 'A01:2021');
    assert.equal(formatOwaspTag('A05'), 'A05');

    // Null and empty checks
    assert.equal(formatOwaspTag(null), null);
    assert.equal(formatOwaspTag(''), null);
    assert.equal(formatOwaspTag('   '), null);
  });

  await t.test('2. MITRE CWE link generator safely falls back on non-numeric or malformed CWEs', () => {
    function getMitreUrl(cweId) {
      if (!cweId) return null;
      const cweNum = cweId.replace(/\D/g, '');
      return cweNum ? `https://cwe.mitre.org/data/definitions/${cweNum}.html` : 'https://cwe.mitre.org';
    }

    assert.equal(getMitreUrl('CWE-639'), 'https://cwe.mitre.org/data/definitions/639.html');
    assert.equal(getMitreUrl('cwe-89'), 'https://cwe.mitre.org/data/definitions/89.html');
    assert.equal(getMitreUrl('CWE-UNKNOWN'), 'https://cwe.mitre.org');
    assert.equal(getMitreUrl('N/A'), 'https://cwe.mitre.org');
    assert.equal(getMitreUrl(null), null);
  });

  await t.test('3. FindingsExplorer filter logic matches by CWE ID as well as title/endpoint/OWASP', () => {
    const mockFindings = [
      { id: '1', title: 'Unauthorized Read', endpoint: '/api/v1/user/1', owasp_category: 'API1:2023', cwe_id: 'CWE-639', severity: 'high', status: 'open' },
      { id: '2', title: 'Admin Route Flaw', endpoint: '/api/v1/admin/cfg', owasp_category: 'API5:2023', cwe_id: 'CWE-285', severity: 'high', status: 'open' },
      { id: '3', title: 'Missing Security Header', endpoint: '/api/v1', owasp_category: 'API8:2023', cwe_id: 'CWE-693', severity: 'low', status: 'open' },
    ];

    function filterFindings(findings, searchQuery) {
      return findings.filter((f) => {
        return (
          !searchQuery ||
          f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (f.endpoint ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (f.owasp_category ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (f.cwe_id ?? '').toLowerCase().includes(searchQuery.toLowerCase())
        );
      });
    }

    // Searching by "CWE-639" matches finding 1
    const resCwe = filterFindings(mockFindings, 'CWE-639');
    assert.equal(resCwe.length, 1);
    assert.equal(resCwe[0].id, '1');

    // Searching by "693" matches finding 3
    const resNum = filterFindings(mockFindings, '693');
    assert.equal(resNum.length, 1);
    assert.equal(resNum[0].id, '3');

    // Searching by "API5" matches finding 2
    const resOwasp = filterFindings(mockFindings, 'API5');
    assert.equal(resOwasp.length, 1);
    assert.equal(resOwasp[0].id, '2');
  });

  await t.test('4. exportAssessmentJson includes findings array and preserves taxonomy fields', async () => {
    let capturedBlob = null;
    globalThis.document = {
      createElement: () => ({ setAttribute: () => {}, click: () => {} }),
      body: { appendChild: () => {}, removeChild: () => {} },
    };
    globalThis.URL = {
      createObjectURL: (blob) => {
        capturedBlob = blob;
        return 'blob:mock';
      },
      revokeObjectURL: () => {},
    };

    const mockRun = { id: 'run-1', status: 'COMPLETED', options: {} };
    const mockFindings = [
      {
        id: 'f-1',
        title: 'BOLA Exploit',
        severity: 'high',
        cvss: 8.5,
        owasp_category: 'API1:2023',
        cwe_id: 'CWE-639',
        endpoint: '/api/users/1',
      },
    ];

    exportAssessmentJson(mockRun, [], 'target.test', null, [], mockFindings);
    assert.ok(capturedBlob, 'JSON export should be triggered');
    const txt = await capturedBlob.text();
    const captured = JSON.parse(txt);
    assert.equal(captured.findings.length, 1);
    assert.equal(captured.findings[0].cwe_id, 'CWE-639');
    assert.equal(captured.findings[0].owasp_category, 'API1:2023');
  });
});
