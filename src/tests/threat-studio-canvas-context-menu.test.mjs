import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Canvas Quick-Action Context Menu', () => {
  const menuPath = path.resolve('ptk-frontend/src/features/threat-studio/components/CanvasContextMenu.tsx');
  const menuSource = fs.readFileSync(menuPath, 'utf8');

  const canvasPath = path.resolve('ptk-frontend/src/features/threat-studio/components/ThreatCanvas.tsx');
  const canvasSource = fs.readFileSync(canvasPath, 'utf8');

  const pagePath = path.resolve('ptk-frontend/src/app/threat-studio/[id]/page.tsx');
  const pageSource = fs.readFileSync(pagePath, 'utf8');

  const flowModalPath = path.resolve('ptk-frontend/src/features/threat-studio/components/CreateFlowModal.tsx');
  const flowModalSource = fs.readFileSync(flowModalPath, 'utf8');

  it('exports CanvasContextMenu component and props interface', () => {
    assert.ok(menuSource.includes('export function CanvasContextMenu'), 'CanvasContextMenu is exported');
    assert.ok(menuSource.includes('export interface CanvasContextMenuProps'), 'CanvasContextMenuProps is exported');
  });

  it('renders all 6 quick actions and component summary header', () => {
    assert.ok(menuSource.includes('Add Custom Threat'), 'renders Add Custom Threat');
    assert.ok(menuSource.includes('Edit Element'), 'renders Edit Element');
    assert.ok(menuSource.includes('Filter Node Threats'), 'renders Filter Node Threats');
    assert.ok(menuSource.includes('Connect Data Flow'), 'renders Connect Data Flow');
    assert.ok(menuSource.includes('Copy Element ID'), 'renders Copy Element ID');
    assert.ok(menuSource.includes('Delete Element'), 'renders Delete Element');
    assert.ok(menuSource.includes('component.component_type'), 'displays component type in header');
    assert.ok(menuSource.includes('sensitivity_score'), 'displays sensitivity tier in header');
  });

  it('strictly adheres to design system token discipline with zero hardcoded hex colors', () => {
    const cleanMenu = menuSource.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    const hexPattern = /#[0-9a-fA-F]{3,6}/;
    assert.strictEqual(
      hexPattern.test(cleanMenu),
      false,
      'CanvasContextMenu must not contain hardcoded hex colors'
    );
    assert.ok(menuSource.includes('var(--bg-elevated)'), 'uses var(--bg-elevated) surface token');
    assert.ok(menuSource.includes('var(--border-strong)'), 'uses var(--border-strong) token');
    assert.ok(menuSource.includes('var(--sev-critical-text)'), 'uses var(--sev-critical-text) token');
  });

  it('implements viewport boundary clamping for screen edges and zero-flash synchronous positioning', () => {
    assert.ok(menuSource.includes('window.innerWidth'), 'calculates maxX using window.innerWidth');
    assert.ok(menuSource.includes('window.innerHeight'), 'calculates maxY using window.innerHeight');
    assert.ok(menuSource.includes('clampPos'), 'defines synchronous clampPos helper');
    assert.ok(menuSource.includes('Math.min'), 'clamps coordinate with Math.min and Math.max');
  });

  it('listens for Escape key and outside mousedown to dismiss menu', () => {
    assert.ok(menuSource.includes("e.key === 'Escape'"), 'handles Escape key dismissal');
    assert.ok(menuSource.includes('mousedown'), 'registers mousedown event listener for outside click');
    assert.ok(menuSource.includes('removeEventListener'), 'cleans up event listeners on unmount');
  });

  it('enforces draft mode gating for mutating actions', () => {
    assert.ok(menuSource.includes('isDraft && onAddThreat'), 'guards Add Threat with isDraft');
    assert.ok(menuSource.includes('isDraft && onEditComponent'), 'guards Edit Element with isDraft');
    assert.ok(menuSource.includes('isDraft && onConnectFlow'), 'guards Connect Flow with isDraft');
    assert.ok(menuSource.includes('isDraft && onDeleteComponent'), 'guards Delete Element with isDraft');
  });

  it('provides safe two-stage inline deletion confirmation', () => {
    assert.ok(menuSource.includes('confirmDelete'), 'maintains confirmDelete state');
    assert.ok(menuSource.includes('setConfirmDelete(true)'), 'toggles confirmDelete prompt on initial click');
    assert.ok(menuSource.includes('Delete element &amp; flows?') || menuSource.includes('Delete element & flows?'), 'displays confirmation message');
    assert.ok(menuSource.includes('onDeleteComponent(component.id)'), 'calls onDeleteComponent on confirmation');
    assert.ok(menuSource.includes('setConfirmDelete(false)'), 'allows cancelling deletion');
  });

  it('wires onNodeContextMenu and CanvasContextMenu into ThreatCanvas with auto-dismiss on drag/pan', () => {
    assert.ok(canvasSource.includes('onNodeContextMenu'), 'ThreatCanvas registers onNodeContextMenu');
    assert.ok(canvasSource.includes('event.preventDefault()'), 'prevents default browser context menu');
    assert.ok(canvasSource.includes('setContextMenu'), 'updates contextMenu coordinates and target component');
    assert.ok(canvasSource.includes('<CanvasContextMenu'), 'renders CanvasContextMenu');
    assert.ok(canvasSource.includes('onMoveStart={() => setContextMenu(null)}'), 'dismisses on pan/zoom');
    assert.ok(canvasSource.includes('onNodeDragStart={() => setContextMenu(null)}'), 'dismisses on node drag');
    assert.ok(canvasSource.includes('onPaneContextMenu={() => setContextMenu(null)}'), 'dismisses on empty pane right click');
    assert.ok(canvasSource.includes('!components.some((c) => c.id === contextMenu.component.id)'), 'dismisses if target component was removed');
  });

  it('wires onAddThreat and onEditComponent with modals in page.tsx', () => {
    assert.ok(pageSource.includes('onAddThreat={(comp) => setCanvasCustomThreatComp(comp)}'), 'ThreatCanvas wired with onAddThreat');
    assert.ok(pageSource.includes('onEditComponent={(comp) => setCanvasEditComp(comp)}'), 'ThreatCanvas wired with onEditComponent');
    assert.ok(pageSource.includes('<CreateCustomThreatModal'), 'renders CreateCustomThreatModal');
    assert.ok(pageSource.includes('<EditComponentModal'), 'renders EditComponentModal');
    assert.ok(pageSource.includes('canvasCustomThreatComp'), 'controls CreateCustomThreatModal open state');
    assert.ok(pageSource.includes('canvasEditComp'), 'controls EditComponentModal open state');
  });

  it('handles Connect Flow edge case with target selection when initiated from context menu', () => {
    assert.ok(flowModalSource.includes('availableTargets'), 'CreateFlowModal accepts availableTargets');
    assert.ok(flowModalSource.includes('target_component_id'), 'CreateFlowModal passes selected target_component_id');
    assert.ok(pageSource.includes('availableTargets={components'), 'page.tsx supplies filtered candidate components to CreateFlowModal');
  });
});
