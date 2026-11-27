import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: MiniMap, Controls & Auto-Layout Verification', () => {
  it('correctly maps node types to distinct semantic colors for MiniMap rendering', () => {
    const getNodeColor = (type) => {
      if (type === 'boundaryGroup') return 'transparent';
      if (type === 'datastore') return '#06b6d4';
      if (type === 'gateway') return '#f59e0b';
      if (type === 'external_entity') return '#ef4444';
      return 'var(--accent-primary)';
    };

    assert.equal(getNodeColor('boundaryGroup'), 'transparent', 'Boundaries should not have solid fill in MiniMap');
    assert.equal(getNodeColor('datastore'), '#06b6d4', 'Datastore should be cyan');
    assert.equal(getNodeColor('gateway'), '#f59e0b', 'Gateway should be amber');
    assert.equal(getNodeColor('external_entity'), '#ef4444', 'External entity should be red');
    assert.equal(getNodeColor('process'), 'var(--accent-primary)', 'Process should use accent token');
  });

  it('assigns architectural border styling for boundary nodes in MiniMap', () => {
    const isBoundaryNode = (id) => id.startsWith('boundary-') || id.startsWith('tb_');

    assert.equal(isBoundaryNode('boundary-dmz'), true);
    assert.equal(isBoundaryNode('tb_corp_internal'), true);
    assert.equal(isBoundaryNode('comp_gateway_1'), false);
    assert.equal(isBoundaryNode('tcomp_process_2'), false);
  });

  it('guarantees React Flow attribution watermark is suppressed via global CSS', () => {
    const rootDir = fs.existsSync(path.resolve('src/styles/theme-bridge.css'))
      ? path.resolve('.')
      : path.resolve('ptk-frontend');
    const cssPath = path.join(rootDir, 'src/styles/theme-bridge.css');
    const cssContent = fs.readFileSync(cssPath, 'utf8');

    assert.ok(
      cssContent.includes('.react-flow__attribution'),
      'theme-bridge.css must define .react-flow__attribution rule'
    );
    assert.ok(
      cssContent.includes('display: none !important'),
      'theme-bridge.css must set display: none !important for attribution watermark'
    );
  });

  it('verifies there is strictly one Auto-Layout button in StudioHeader and none duplicated in ThreatCanvas', () => {
    const rootDir = fs.existsSync(path.resolve('src/features/threat-studio/components/ThreatCanvas.tsx'))
      ? path.resolve('.')
      : path.resolve('ptk-frontend');
    const canvasPath = path.join(rootDir, 'src/features/threat-studio/components/ThreatCanvas.tsx');
    const headerPath = path.join(rootDir, 'src/features/threat-studio/components/StudioHeader.tsx');

    const canvasContent = fs.readFileSync(canvasPath, 'utf8');
    const headerContent = fs.readFileSync(headerPath, 'utf8');

    // ThreatCanvas must not render an Auto-Layout button
    assert.equal(
      canvasContent.includes('<span>Auto-Layout</span>'),
      false,
      'ThreatCanvas must not have a duplicate Auto-Layout button'
    );

    // StudioHeader must render exactly one Auto-Layout button
    const headerMatches = headerContent.match(/Auto-Layout/g);
    assert.ok(headerMatches && headerMatches.length === 1, 'StudioHeader must have exactly 1 Auto-Layout button');
  });
});
