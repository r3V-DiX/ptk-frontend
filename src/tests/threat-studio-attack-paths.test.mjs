import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Attack Paths & Crown Jewels UI Integration', () => {
  const root = process.cwd();
  const rightPanelPath = path.resolve(root, 'ptk-frontend/src/features/threat-studio/components/RightPanel/RightPanel.tsx');
  const attackPathsSectionPath = path.resolve(root, 'ptk-frontend/src/features/threat-studio/components/RightPanel/sections/AttackPathsSection.tsx');
  const canvasPath = path.resolve(root, 'ptk-frontend/src/features/threat-studio/components/ThreatCanvas.tsx');
  const pagePath = path.resolve(root, 'ptk-frontend/src/app/threat-studio/[id]/page.tsx');
  const typesPath = path.resolve(root, 'ptk-frontend/src/features/threat-studio/api/useThreatModels.ts');
  const datastoreNodePath = path.resolve(root, 'ptk-frontend/src/features/threat-studio/components/nodes/DatastoreNode.tsx');

  const rightPanelSrc = [rightPanelPath, rightPanelPath.replace('RightPanel.tsx', 'inspectors/ComponentInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'inspectors/ThreatInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/ThreatListSection.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/AttackPathsSection.tsx')].map((p) => fs.readFileSync(p, 'utf-8')).join('\n');
  const canvasSrc = fs.readFileSync(canvasPath, 'utf-8');
  const pageSrc = fs.readFileSync(pagePath, 'utf-8');
  const typesSrc = fs.readFileSync(typesPath, 'utf-8');
  const datastoreNodeSrc = fs.readFileSync(datastoreNodePath, 'utf-8');

  it('exports CrownJewelItem and AttackPathItem from useThreatModels.ts', () => {
    assert.match(typesSrc, /export interface CrownJewelItem/);
    assert.match(typesSrc, /export interface AttackPathItem/);
    assert.match(typesSrc, /crown_jewel_id:\s*string/);
    assert.match(typesSrc, /hop_components:\s*string\[\]/);
    assert.match(typesSrc, /choke_point_ids:\s*string\[\]/);
    assert.match(typesSrc, /is_blocked:\s*boolean/);
  });

  it('renders Attack Paths tab and list cards in RightPanel.tsx', () => {
    assert.match(rightPanelSrc, /activeTab === 'attack_paths'/);
    assert.match(rightPanelSrc, /Attack Paths \(\{attackPaths\.length\}\)/);
    assert.match(rightPanelSrc, /Traversal Route/);
    assert.match(rightPanelSrc, /Highlight on Canvas/);
    assert.match(rightPanelSrc, /Clear Canvas Highlight/);
    assert.match(rightPanelSrc, /Open Vector|Open Attack Vector/);
    assert.match(rightPanelSrc, /Blocked/);
  });

  it('renders Crown Jewel and Choke Point visual elements in ThreatCanvas.tsx', () => {
    assert.match(canvasSrc, /selectedAttackPath/);
    assert.match(canvasSrc, /crownJewels/);
    assert.match(canvasSrc, /Active Attack Traversal Overlay/);
    assert.match(canvasSrc, /Crown Jewel/);
    assert.match(canvasSrc, /Choke Point/);
    assert.match(canvasSrc, /isPathEdge/);
    assert.match(canvasSrc, /strokeColor = 'var\(--sev-critical\)'/);
  });

  it('renders Crown Jewel badge in DatastoreNode.tsx', () => {
    assert.match(datastoreNodeSrc, /isCrownJewel/);
    assert.match(datastoreNodeSrc, /JEWEL/);
    assert.match(datastoreNodeSrc, /Gem/);
  });

  it('wires attackPaths and crownJewels state in threat studio page.tsx', () => {
    assert.match(pageSrc, /data\?\.crown_jewels/);
    assert.match(pageSrc, /data\?\.attack_paths/);
    assert.match(pageSrc, /selectedAttackPath/);
    assert.match(pageSrc, /onClearAttackPath/);
    assert.match(pageSrc, /onSelectAttackPath/);
  });

  it('ensures design tokens are used with zero hardcoded hex colors in new attack path UI', () => {
    const hexPattern = /#[0-9a-fA-F]{3,8}\b/;
    assert.ok(!hexPattern.test(rightPanelSrc.slice(rightPanelSrc.indexOf('activeTab === \'attack_paths\''))));
  });
});
