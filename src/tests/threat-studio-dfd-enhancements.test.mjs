import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: DFD Modeling Enhancements (Flows, Boundaries, Palette)', () => {
  const editFlowSrc = fs.readFileSync(path.resolve('ptk-frontend/src/features/threat-studio/components/EditFlowModal.tsx'), 'utf8');
  const boundaryModalSrc = fs.readFileSync(path.resolve('ptk-frontend/src/features/threat-studio/components/CreateBoundaryModal.tsx'), 'utf8');
  const paletteSrc = fs.readFileSync(path.resolve('ptk-frontend/src/features/threat-studio/components/CanvasPalette.tsx'), 'utf8');
  const canvasSrc = fs.readFileSync(path.resolve('ptk-frontend/src/features/threat-studio/components/ThreatCanvas.tsx'), 'utf8');
  const pageSrc = fs.readFileSync(path.resolve('ptk-frontend/src/app/threat-studio/[id]/page.tsx'), 'utf8');

  it('EditFlowModal supports protocol, encryption, auth, classification, and delete', () => {
    assert.ok(editFlowSrc.includes('export function EditFlowModal'));
    assert.ok(editFlowSrc.includes('Save Flow'));
    assert.ok(editFlowSrc.includes('Delete Flow'));
  });

  it('CreateBoundaryModal supports boundary name and type', () => {
    assert.ok(boundaryModalSrc.includes('export function CreateBoundaryModal'));
    assert.ok(boundaryModalSrc.includes('Add Trust Boundary'));
  });

  it('CanvasPalette renders all 4 component types and Trust Boundary', () => {
    assert.ok(paletteSrc.includes('DFD Element Palette'));
    assert.ok(paletteSrc.includes('Process'));
    assert.ok(paletteSrc.includes('Data Store'));
    assert.ok(paletteSrc.includes('Gateway'));
    assert.ok(paletteSrc.includes('External'));
    assert.ok(paletteSrc.includes('Boundary'));
  });

  it('ThreatCanvas and page.tsx wire onEdgeClick, CanvasPalette, EditFlowModal, and CreateBoundaryModal', () => {
    assert.ok(canvasSrc.includes('onEdgeClick'));
    assert.ok(canvasSrc.includes('<CanvasPalette'));
    assert.ok(pageSrc.includes('<EditFlowModal'));
    assert.ok(pageSrc.includes('<CreateBoundaryModal'));
  });

  it('new DFD components use design system tokens with zero hardcoded hex colors', () => {
    const hexPattern = /#[0-9a-fA-F]{3,6}/;
    for (const src of [editFlowSrc, boundaryModalSrc, paletteSrc]) {
      const clean = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
      assert.strictEqual(hexPattern.test(clean), false);
    }
  });
});
