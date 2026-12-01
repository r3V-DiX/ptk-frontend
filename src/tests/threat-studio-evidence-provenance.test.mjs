import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Evidence Provenance & Confidence Layer (Gap 2)', () => {
  const rootDir = process.cwd();

  it('verifies EvidenceRecordItem type and CanvasComponent provenance & confidence fields', () => {
    const typesPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/types/threatStudio.ts');
    const content = fs.readFileSync(typesPath, 'utf8');

    assert.ok(content.includes('export interface EvidenceRecordItem'), 'threatStudio.ts must export EvidenceRecordItem interface');
    assert.ok(content.includes('source_tool: string'), 'EvidenceRecordItem must specify source_tool');
    assert.ok(content.includes('evidence_type: string'), 'EvidenceRecordItem must specify evidence_type');
    assert.ok(content.includes('confidence: number'), 'EvidenceRecordItem must specify confidence');

    const canvasPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/ThreatCanvas.tsx');
    const canvasContent = fs.readFileSync(canvasPath, 'utf8');
    assert.ok(canvasContent.includes('confidence?: number;'), 'CanvasComponent must declare confidence field');
    assert.ok(canvasContent.includes('evidence_refs?: string[];'), 'CanvasComponent must declare evidence_refs field');
  });

  it('verifies ProcessNode and GatewayNode render confidence & provenance badges', () => {
    const procPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/nodes/ProcessNode.tsx');
    const procContent = fs.readFileSync(procPath, 'utf8');
    assert.ok(procContent.includes('renderProvenanceBadge'), 'ProcessNode must declare renderProvenanceBadge function');
    assert.ok(procContent.includes('% Verified'), 'ProcessNode must display verified percentage');
    assert.ok(procContent.includes('% Inferred'), 'ProcessNode must display inferred percentage');

    const gwPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/nodes/GatewayNode.tsx');
    const gwContent = fs.readFileSync(gwPath, 'utf8');
    assert.ok(gwContent.includes('renderProvenanceBadge'), 'GatewayNode must declare renderProvenanceBadge function');
    assert.ok(gwContent.includes('% Verified'), 'GatewayNode must display verified percentage');
  });

  it('verifies RightPanel displays Component Provenance & Confidence bar and Supporting Scan Evidence', () => {
    const rightPanelPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/RightPanel/RightPanel.tsx');
    const content = [rightPanelPath, rightPanelPath.replace('RightPanel.tsx', 'inspectors/ComponentInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'inspectors/ThreatInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/ThreatListSection.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/AttackPathsSection.tsx')].map((p) => fs.readFileSync(p, 'utf8')).join('\n');

    assert.ok(content.includes('evidenceRecords'), 'RightPanelProps must accept evidenceRecords array');
    assert.ok(content.includes('Provenance & Confidence'), 'RightPanel must render Provenance & Confidence header');
    assert.ok(content.includes('Supporting Scan Evidence'), 'RightPanel must render Supporting Scan Evidence block when refs match');
    assert.ok(content.includes('compConfidence'), 'RightPanel must compute and display compConfidence');
  });

  it('verifies RightPanel implements Threat Inspector with Threat Evidence Provenance and Scan Context', () => {
    const rightPanelPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/RightPanel/RightPanel.tsx');
    const content = [rightPanelPath, rightPanelPath.replace('RightPanel.tsx', 'inspectors/ComponentInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'inspectors/ThreatInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/ThreatListSection.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/AttackPathsSection.tsx')].map((p) => fs.readFileSync(p, 'utf8')).join('\n');

    assert.ok(content.includes('Threat Finding Inspector'), 'RightPanel must render Threat Finding Inspector header');
    assert.ok(content.includes('Threat Evidence Provenance'), 'RightPanel must render Threat Evidence Provenance section');
    assert.ok(content.includes('Target Architecture Element'), 'RightPanel must display Target Architecture Element');
    assert.ok(content.includes('threatConfidence'), 'RightPanel must compute evidence-weighted threatConfidence');
    assert.ok(content.includes('threatEvidence'), 'RightPanel must resolve threatEvidence from evidenceRecords');
  });

  it('verifies RightPanel tags threats with Scan Evidence vs Heuristic', () => {
    const rightPanelPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/RightPanel/RightPanel.tsx');
    const content = [rightPanelPath, rightPanelPath.replace('RightPanel.tsx', 'inspectors/ComponentInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'inspectors/ThreatInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/ThreatListSection.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/AttackPathsSection.tsx')].map((p) => fs.readFileSync(p, 'utf8')).join('\n');

    assert.ok(content.includes('Scan Evidence'), 'RightPanel must tag threats backed by scan evidence with Scan Evidence badge');
    assert.ok(content.includes('Heuristic'), 'RightPanel must tag unbacked threats with Heuristic badge');
  });

  it('verifies page.tsx wires selectedThreat and onSelectThreat into RightPanel', () => {
    const pagePath = path.join(rootDir, 'ptk-frontend/src/app/threat-studio/[id]/page.tsx');
    const content = fs.readFileSync(pagePath, 'utf8');

    assert.ok(content.includes('selectedThreat={selectedThreat}'), 'page.tsx must pass selectedThreat to RightPanel');
    assert.ok(content.includes('onSelectThreat='), 'page.tsx must pass onSelectThreat to RightPanel');
    assert.ok(content.includes('evidenceRecords={data?.evidence_records ?? []}'), 'page.tsx must pass evidenceRecords to RightPanel');
  });

  it('verifies studio.py and create_import.py wire EvidenceLedger and serialize evidence_records', () => {
    const createImportPath = path.join(rootDir, 'ptk-backend/app/api/v2/threat_models/create_import.py');
    const createImportContent = fs.readFileSync(createImportPath, 'utf8');
    assert.ok(createImportContent.includes('EvidenceLedger(db'), 'create_import.py must instantiate EvidenceLedger');
    assert.ok(createImportContent.includes('evidence_by_cluster=evidence_by_cluster'), 'create_import.py must pass evidence_by_cluster to synthesize_topology');

    const studioPath = path.join(rootDir, 'ptk-backend/app/api/v2/threat_models/studio.py');
    const studioContent = fs.readFileSync(studioPath, 'utf8');
    assert.ok(studioContent.includes('"evidence_records": evidence_records'), 'studio.py must serialize top-level evidence_records');
    assert.ok(studioContent.includes('"confidence": c.confidence'), 'studio.py must serialize component confidence');
    assert.ok(studioContent.includes('"evidence_refs": c.evidence_refs'), 'studio.py must serialize component evidence_refs');
  });
});
