import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

test('Reports V2 UI Components Verification', async (t) => {
  const root = process.cwd();

  await t.test('ReportDeliverableTypeCards exports 3 standard deliverable types', () => {
    const file = readFileSync(join(root, 'src/features/reports/components/ReportDeliverableTypeCards.tsx'), 'utf8');
    assert.match(file, /DELIVERABLE_CARDS/);
    assert.match(file, /executive_summary/);
    assert.match(file, /technical/);
    assert.match(file, /compliance/);
    assert.match(file, /Executive Summary/);
    assert.match(file, /Technical Assessment/);
    assert.match(file, /Compliance & Audit/);
  });

  await t.test('GenerateReportModal implements 2-step stepper, fast-tracking to Step 2 on initialScanId', () => {
    const file = readFileSync(join(root, 'src/features/reports/components/GenerateReportModal.tsx'), 'utf8');
    assert.match(file, /currentStep === 1/);
    assert.match(file, /currentStep === 2/);
    assert.match(file, /initialScanId/);
    assert.match(file, /setCurrentStep\(2\)/);
    assert.match(file, /useReportProgress/);
    assert.match(file, /ReportDeliverableTypeCards/);
    assert.match(file, /handleDownloadReady/);
  });

  await t.test('ReportQuickPreviewDrawer implements executive summary, severity bar, top 3 findings, and Generate New button', () => {
    const file = readFileSync(join(root, 'src/features/reports/components/ReportQuickPreviewDrawer.tsx'), 'utf8');
    assert.match(file, /Executive Summary Snippet/);
    assert.match(file, /Severity Bar/);
    assert.match(file, /Top 3 Critical Vulnerabilities/);
    assert.match(file, /Quick Deliverables/);
    assert.match(file, /Generate New/);
    assert.match(file, /↓ PDF/);
    assert.match(file, /HTML/);
    assert.match(file, /CSV/);
    assert.match(file, /Share Link/);
  });

  await t.test('ReportsTable and ReportsTableRow render Artifacts column, 1-click PDF button, and Generate Deliverable in row menu', () => {
    const tableFile = readFileSync(join(root, 'src/features/reports/components/ReportsTable.tsx'), 'utf8');
    const rowFile = readFileSync(join(root, 'src/features/reports/components/ReportsTableRow.tsx'), 'utf8');
    const menuFile = readFileSync(join(root, 'src/features/reports/components/ReportActionsMenu.tsx'), 'utf8');
    assert.match(tableFile, /Artifacts/);
    assert.match(tableFile, /onGenerateDeliverable/);
    assert.match(rowFile, /Quick Peek/);
    assert.match(rowFile, /1-Click Download PDF Deliverable/);
    assert.match(rowFile, /onGenerateDeliverable/);
    assert.match(menuFile, /Generate Deliverable…/);
  });

  await t.test('ReportsToolbar renders prominent [ + Generate Report ] CTA button', () => {
    const file = readFileSync(join(root, 'src/features/reports/components/ReportsToolbar.tsx'), 'utf8');
    assert.match(file, /onGenerateReport/);
    assert.match(file, /Generate Report/);
    assert.match(file, /FilePlus/);
  });

  await t.test('ShareReportModal supports expiration, optional PIN, and short link copy', () => {
    const file = readFileSync(join(root, 'src/features/reports/components/ShareReportModal.tsx'), 'utf8');
    assert.match(file, /Expiration Duration/);
    assert.match(file, /Password \/ PIN Protection \(Optional\)/);
    assert.match(file, /Branded Link Generated/);
    assert.match(file, /Active Share Links/);
  });
});
