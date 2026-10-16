import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

test('Reports V2 Edge Cases & Robustness Checks', async (t) => {
  const root = process.cwd();

  await t.test('ReportsTableRow: 1-click PDF button is gracefully disabled when artifact is not ready', () => {
    const file = readFileSync(join(root, 'src/features/reports/components/ReportsTableRow.tsx'), 'utf8');
    assert.match(file, /isPdfReady/);
    assert.match(file, /disabled=\{!isPdfReady \|\| isPdfBusy\}/);
    assert.match(file, /Report deliverable pending or generating/);
    assert.match(file, /PDF format not generated for this assessment/);
  });

  await t.test('ReportQuickPreviewDrawer: Handles empty findings, zero counts, and telemetry errors gracefully', () => {
    const file = readFileSync(join(root, 'src/features/reports/components/ReportQuickPreviewDrawer.tsx'), 'utf8');
    assert.match(file, /totalFindings === 0/);
    assert.match(file, /fetchError/);
    assert.match(file, /Full findings remain accessible on the details page/);
    assert.match(file, /isPdfAvailable/);
    assert.match(file, /isHtmlAvailable/);
    assert.match(file, /isCsvAvailable/);
    assert.match(file, /No active security findings in this deliverable/);
  });

  await t.test('ShareReportModal: Handles clipboard failure fallback and non-standard environments', () => {
    const file = readFileSync(join(root, 'src/features/reports/components/ShareReportModal.tsx'), 'utf8');
    assert.match(file, /navigator\?\.clipboard\?\.writeText/);
    assert.match(file, /document\.createElement\('textarea'\)/);
    assert.match(file, /document\.execCommand\('copy'\)/);
    assert.match(file, /Failed to copy link to clipboard automatically/);
    assert.match(file, /expiresInDays === -1 \? undefined : expiresInDays/);
  });
});
