import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Component and Threat Mutations Integration', () => {
  const canvasPath = path.resolve('ptk-frontend/src/features/threat-studio/components/ThreatCanvas.tsx');
  const canvasSource = fs.readFileSync(canvasPath, 'utf8');

  const rightPanelPath = path.resolve('ptk-frontend/src/features/threat-studio/components/RightPanel.tsx');
  const rightPanelSource = fs.readFileSync(rightPanelPath, 'utf8');

  const editModalPath = path.resolve('ptk-frontend/src/features/threat-studio/components/EditComponentModal.tsx');
  const editModalSource = fs.readFileSync(editModalPath, 'utf8');

  const createThreatModalPath = path.resolve('ptk-frontend/src/features/threat-studio/components/CreateCustomThreatModal.tsx');
  const createThreatModalSource = fs.readFileSync(createThreatModalPath, 'utf8');

  const apiPath = path.resolve('ptk-frontend/src/features/threat-studio/api/useThreatModels.ts');
  const apiSource = fs.readFileSync(apiPath, 'utf8');

  it('exports all necessary mutation hooks in useThreatModels', () => {
    assert.ok(apiSource.includes('useDeleteComponent'), 'useThreatModels exports useDeleteComponent');
    assert.ok(apiSource.includes('useUpdateComponent'), 'useThreatModels exports useUpdateComponent');
    assert.ok(apiSource.includes('useCreateCustomThreat'), 'useThreatModels exports useCreateCustomThreat');
    assert.ok(apiSource.includes('useUpdateThreat'), 'useThreatModels exports useUpdateThreat');
    assert.ok(apiSource.includes('useDeleteThreat'), 'useThreatModels exports useDeleteThreat');
  });

  it('ThreatCanvas handles onNodesDelete and onEdgesDelete and syncs to backend', () => {
    assert.ok(canvasSource.includes('handleNodesDelete'), 'ThreatCanvas defines handleNodesDelete');
    assert.ok(canvasSource.includes('handleEdgesDelete'), 'ThreatCanvas defines handleEdgesDelete');
    assert.ok(canvasSource.includes('onNodesDelete={handleNodesDelete}'), 'ReactFlow is wired with onNodesDelete');
    assert.ok(canvasSource.includes('onEdgesDelete={handleEdgesDelete}'), 'ReactFlow is wired with onEdgesDelete');
    assert.ok(canvasSource.includes('onDeleteComponent'), 'ThreatCanvas accepts onDeleteComponent callback');
    assert.ok(canvasSource.includes('onDeleteFlow'), 'ThreatCanvas accepts onDeleteFlow callback');
  });

  it('RightPanel provides component edit and delete actions', () => {
    assert.ok(rightPanelSource.includes('onUpdateComponent'), 'RightPanel accepts onUpdateComponent');
    assert.ok(rightPanelSource.includes('onDeleteComponent'), 'RightPanel accepts onDeleteComponent');
    assert.ok(rightPanelSource.includes('EditComponentModal'), 'RightPanel renders EditComponentModal');
  });

  it('RightPanel supports custom threat creation and deletion', () => {
    assert.ok(rightPanelSource.includes('CreateCustomThreatModal'), 'RightPanel renders CreateCustomThreatModal');
    assert.ok(rightPanelSource.includes('onCreateCustomThreat'), 'RightPanel accepts onCreateCustomThreat');
    assert.ok(rightPanelSource.includes('Add custom user-defined threat'), 'RightPanel has Add Custom Threat trigger');
    assert.ok(rightPanelSource.includes('selectedThreat.is_custom'), 'RightPanel checks if threat is custom for deletion');
    assert.ok(rightPanelSource.includes('onDeleteThreat'), 'RightPanel provides delete threat callback');
  });

  it('modals enforce design system token discipline with zero hardcoded hex colors', () => {
    const hexPattern = /#[0-9a-fA-F]{3,6}/;

    const cleanEditModal = editModalSource.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    assert.strictEqual(
      hexPattern.test(cleanEditModal),
      false,
      'EditComponentModal must not use hardcoded hex colors'
    );

    const cleanCreateThreatModal = createThreatModalSource.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    assert.strictEqual(
      hexPattern.test(cleanCreateThreatModal),
      false,
      'CreateCustomThreatModal must not use hardcoded hex colors'
    );
  });
});
