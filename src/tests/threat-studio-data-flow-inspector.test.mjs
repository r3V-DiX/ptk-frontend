import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pageSrc = fs.readFileSync(
  path.join(root, 'ptk-frontend/src/app/threat-studio/[id]/page.tsx'),
  'utf-8'
);
const canvasSrc = fs.readFileSync(
  path.join(root, 'ptk-frontend/src/features/threat-studio/components/ThreatCanvas.tsx'),
  'utf-8'
);
const rightPanelSrc = fs.readFileSync(
  path.join(root, 'ptk-frontend/src/features/threat-studio/components/RightPanel/RightPanel.tsx'),
  'utf-8'
);
const inspectorSrc = fs.readFileSync(
  path.join(
    root,
    'ptk-frontend/src/features/threat-studio/components/RightPanel/inspectors/DataFlowInspector.tsx'
  ),
  'utf-8'
);

describe('Threat Studio: Data Flow Inspector (P2)', () => {
  it('wires onSelectFlow on ThreatCanvas edge click while preserving onEditFlow fallback', () => {
    assert.match(canvasSrc, /onSelectFlow\?:\s*\(flow:\s*CanvasDataFlow\s*\|\s*null\)\s*=>\s*void/);
    assert.match(canvasSrc, /if\s*\(onSelectFlow\)\s*\{\s*onSelectFlow\(flow\);/);
    assert.match(canvasSrc, /else\s*\{\s*onEditFlow\?\.\(flow\);/);
  });

  it('renders DataFlowInspector in RightPanel when selectedFlow is set', () => {
    assert.match(rightPanelSrc, /selectedFlow\s*\?\s*\(\s*[\s\S]*?<DataFlowInspector/);
    assert.match(rightPanelSrc, /onClose=\{\(\)\s*=>\s*onClearSelectedFlow\?\.\(\)\}/);
    assert.match(rightPanelSrc, /onEditFlow=\{onEditFlow\}/);
  });

  it('displays source, target, protocol, encryption, auth, classification, boundary, and linked threats', () => {
    assert.match(inspectorSrc, /Selected Data Flow/);
    assert.match(inspectorSrc, /Flow Path/);
    assert.match(inspectorSrc, /selectedFlow\.source_component_id/);
    assert.match(inspectorSrc, /selectedFlow\.target_component_id/);
    assert.match(inspectorSrc, /Encrypted.*Unencrypted/s);
    assert.match(inspectorSrc, /Auth Required.*No Auth/s);
    assert.match(inspectorSrc, /Trust Boundary Context/);
    assert.match(inspectorSrc, /Linked STRIDE Threats/);
  });

  it('reuses EditFlowModal via onEditFlow when isDraft is true', () => {
    assert.match(inspectorSrc, /isDraft\s*&&\s*onEditFlow/);
    assert.match(inspectorSrc, /onClick=\{\(\)\s*=>\s*onEditFlow\(selectedFlow\)\}/);
    assert.match(pageSrc, /onEditFlow=\{\(flow\)\s*=>\s*setEditingFlow\(flow\)\}/);
  });

  it('handles missing source/target names and optional metadata gracefully', () => {
    assert.match(inspectorSrc, /'Unknown Source'/);
    assert.match(inspectorSrc, /'Unknown Target'/);
    assert.match(inspectorSrc, /'Unspecified'/);
  });

  it('keeps selection mutually exclusive in page.tsx and restores normal panel on clear', () => {
    assert.match(pageSrc, /handleSelectFlow[\s\S]*?setSelectedComponent\(null\)[\s\S]*?setSelectedThreat\(null\)[\s\S]*?setSelectedAttackPath\(null\)/);
    assert.match(pageSrc, /onClearSelectedFlow=\{\(\)\s*=>\s*setSelectedFlow\(null\)\}/);
  });
});
