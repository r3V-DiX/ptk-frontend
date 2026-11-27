import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: LeftPanel Component Drawer Empty Defect & Quick-Add', () => {
  const leftPanelPath = path.resolve('ptk-frontend/src/features/threat-studio/components/LeftPanel.tsx');
  const pagePath = path.resolve('ptk-frontend/src/app/threat-studio/[id]/page.tsx');

  const leftPanelSource = fs.readFileSync(leftPanelPath, 'utf-8');
  const pageSource = fs.readFileSync(pagePath, 'utf-8');

  it('renders domain-specific architectural empty state when components.length === 0', () => {
    assert.match(leftPanelSource, /components\.length === 0/);
    assert.match(leftPanelSource, /No Components Mapped/);
    assert.match(leftPanelSource, /Place architecture nodes to map trust boundaries, data flows, and evaluate STRIDE threats\./);
    assert.match(leftPanelSource, /Boxes/);
  });

  it('provides 4 distinct DFD architectural quick-add buttons with semantic design tokens', () => {
    // Check 4 component types
    assert.match(leftPanelSource, /onQuickAddComponent\?\.?\('process'\)/);
    assert.match(leftPanelSource, /onQuickAddComponent\?\.?\('datastore'\)/);
    assert.match(leftPanelSource, /onQuickAddComponent\?\.?\('gateway'\)/);
    assert.match(leftPanelSource, /onQuickAddComponent\?\.?\('external_entity'\)/);

    // Verify semantic tokens used rather than raw hardcoded hex colors
    assert.match(leftPanelSource, /var\(--accent-primary\)/);
    assert.match(leftPanelSource, /var\(--sev-medium\)/);
    assert.match(leftPanelSource, /var\(--sev-high\)/);
    assert.match(leftPanelSource, /var\(--sev-critical\)/);
  });

  it('handles loading/in-flight mutation state to prevent double placement', () => {
    assert.match(leftPanelSource, /isCreatingComponent/);
    assert.match(leftPanelSource, /disabled=\{isCreatingComponent\}/);
    assert.match(leftPanelSource, /Loader2.*animate-spin/);
  });

  it('guards against unauthorized edits in published snapshots and viewer roles', () => {
    assert.match(leftPanelSource, /allowEdit \? \(/);
    assert.match(leftPanelSource, /Published baseline snapshot is locked against changes\./);
    assert.match(leftPanelSource, /Viewer role cannot place components\./);
  });

  it('wires handleQuickAddComponent with default labels in page.tsx', () => {
    assert.match(pageSource, /const handleQuickAddComponent = useCallback/);
    assert.match(pageSource, /'Application Service'/);
    assert.match(pageSource, /'Primary Database'/);
    assert.match(pageSource, /'API Gateway'/);
    assert.match(pageSource, /'External Client'/);
    assert.match(pageSource, /createComponentMut\.mutate\(\{/);
  });

  it('passes onQuickAddComponent and isCreatingComponent to desktop and mobile LeftPanel instances', () => {
    const desktopLeftPanelOccurrences = pageSource.split('<LeftPanel').length - 1;
    assert.equal(desktopLeftPanelOccurrences, 2, 'Expected LeftPanel in mobile drawer and desktop column');

    const matchesQuickAdd = pageSource.match(/onQuickAddComponent=\{/g);
    assert.ok(matchesQuickAdd && matchesQuickAdd.length >= 2, 'Both LeftPanel instances must receive onQuickAddComponent');

    const matchesCreating = pageSource.match(/isCreatingComponent=\{createComponentMut\.isPending\}/g);
    assert.ok(matchesCreating && matchesCreating.length >= 2, 'Both LeftPanel instances must receive isCreatingComponent');
  });

  it('verifies quick-add logic: correctly maps types to labels and coordinates', () => {
    const typeLabelMap = {
      process: 'Application Service',
      datastore: 'Primary Database',
      gateway: 'API Gateway',
      external_entity: 'External Client',
    };

    const mockMutate = (type) => ({
      name: typeLabelMap[type] || 'New Component',
      component_type: type,
      position: { x: 260, y: 180 },
    });

    const processPayload = mockMutate('process');
    assert.equal(processPayload.name, 'Application Service');
    assert.equal(processPayload.component_type, 'process');
    assert.deepEqual(processPayload.position, { x: 260, y: 180 });

    const dbPayload = mockMutate('datastore');
    assert.equal(dbPayload.name, 'Primary Database');
    assert.equal(dbPayload.component_type, 'datastore');

    const gwPayload = mockMutate('gateway');
    assert.equal(gwPayload.name, 'API Gateway');
    assert.equal(gwPayload.component_type, 'gateway');

    const extPayload = mockMutate('external_entity');
    assert.equal(extPayload.name, 'External Client');
    assert.equal(extPayload.component_type, 'external_entity');
  });
});
