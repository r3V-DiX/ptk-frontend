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

  it('verifies RightPanel displays Provenance & Confidence bar and Supporting Scan Evidence', () => {
    const rightPanelPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/RightPanel.tsx');
    const content = fs.readFileSync(rightPanelPath, 'utf8');

    assert.ok(content.includes('evidenceRecords'), 'RightPanelProps must accept evidenceRecords array');
    assert.ok(content.includes('Provenance & Confidence'), 'RightPanel must render Provenance & Confidence header');
    assert.ok(content.includes('Supporting Scan Evidence'), 'RightPanel must render Supporting Scan Evidence block when refs match');
    assert.ok(content.includes('compConfidence'), 'RightPanel must compute and display compConfidence');
  });

  it('verifies RightPanel tags threats with Scan Evidence vs Heuristic', () => {
    const rightPanelPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/RightPanel.tsx');
    const content = fs.readFileSync(rightPanelPath, 'utf8');

    assert.ok(content.includes('Scan Evidence'), 'RightPanel must tag threats backed by scan evidence with Scan Evidence badge');
    assert.ok(content.includes('Heuristic'), 'RightPanel must tag unbacked threats with Heuristic badge');
  });

  it('verifies studio.py and create_import.py wire EvidenceLedger and serialize evidence_records', () => {
    const createImportPath = path.join(rootDir, 'ptk-backend/app/api/v2/threat_models/create_import.py');
    const createImportContent = fs.readFileSync(createImportPath, 'utf8');
    assert.ok(createImportContent.includes('EvidenceLedger(db'), 'create_import.py must instantiate EvidenceLedger');
    assert.ok(createImportContent.includes('evidence_ids=evidence_ids'), 'create_import.py must pass evidence_ids to synthesize_topology');

    const studioPath = path.join(rootDir, 'ptk-backend/app/api/v2/threat_models/studio.py');
    const studioContent = fs.readFileSync(studioPath, 'utf8');
    assert.ok(studioContent.includes('"evidence_records": evidence_records'), 'studio.py must serialize top-level evidence_records');
    assert.ok(studioContent.includes('"confidence": c.confidence'), 'studio.py must serialize component confidence');
    assert.ok(studioContent.includes('"evidence_refs": c.evidence_refs'), 'studio.py must serialize component evidence_refs');
  });
});
