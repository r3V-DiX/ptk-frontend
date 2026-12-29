import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseContentDispositionFilename,
  buildBulkFallbackFilename,
  resolveBulkDownloadFilename,
  bulkId8,
} from '../features/bulk-scans/services/bulk-download-filename.ts';

const ID = 'bulk_20261126_044726_b2c3d4e5';
const OLD = /^bulk_[a-z0-9]{8}_export\./;

test('uses server Content-Disposition for every format', () => {
  const cases = {
    pdf: 'pentoolkit-bulk-scan-report-acme-corp-2026-11-26-b2c3d4e5.pdf',
    html: 'pentoolkit-bulk-scan-report-acme-corp-2026-11-26-b2c3d4e5.html',
    json: 'pentoolkit-bulk-scan-report-acme-corp-2026-11-26-b2c3d4e5.json',
    csv: 'pentoolkit-bulk-scan-findings-acme-corp-2026-11-26-b2c3d4e5.csv',
  };
  for (const [fmt, name] of Object.entries(cases)) {
    assert.equal(resolveBulkDownloadFilename(`attachment; filename="${name}"`, ID, fmt), name);
    assert.equal(resolveBulkDownloadFilename(`attachment; filename=${name}`, ID, fmt), name);
    assert.equal(resolveBulkDownloadFilename(`attachment; filename*=UTF-8''${name}`, ID, fmt), name);
  }
});

test('missing or malformed headers fall back to the canonical name, never the old one', () => {
  for (const bad of [undefined, null, '', '   ', 'attachment', 'attachment; filename=', 'inline; filename=""', 42, {}]) {
    for (const fmt of ['pdf', 'html', 'json', 'csv']) {
      const n = resolveBulkDownloadFilename(bad, ID, fmt, { orgSlug: 'Acme Corp', completedAt: '2026-11-26T04:48:00Z' });
      assert.doesNotMatch(n, OLD);
      assert.match(n, new RegExp(`^pentoolkit-bulk-scan-${fmt === 'csv' ? 'findings' : 'report'}-acme-corp-2026-11-26-b2c3d4e5\\.${fmt}$`));
    }
  }
});

test('fallback: personal when no org, UTC date, id8 from the tail', () => {
  assert.equal(
    buildBulkFallbackFilename(ID, 'csv', { completedAt: '2026-11-27T01:00:00+05:30' }),
    'pentoolkit-bulk-scan-findings-personal-2026-11-26-b2c3d4e5.csv',
  );
  assert.equal(bulkId8('bulk:' + ID), 'b2c3d4e5');
  assert.match(buildBulkFallbackFilename(ID, 'pdf'), /^pentoolkit-bulk-scan-report-personal-\d{4}-\d{2}-\d{2}-b2c3d4e5\.pdf$/);
});

test('header cannot inject paths', () => {
  const n = parseContentDispositionFilename('attachment; filename="../../etc/passwd"');
  assert.ok(!n.includes('/') && !n.startsWith('.'));
  assert.ok(!parseContentDispositionFilename('attachment; filename="a/b\\c.pdf"').includes('/'));
});
