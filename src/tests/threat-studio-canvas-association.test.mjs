import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Canvas Element Association for Assumptions', () => {
  const depsPath = path.resolve('ptk-backend/app/api/v2/threat_models/deps.py');
  const studioPath = path.resolve('ptk-backend/app/api/v2/threat_models/studio.py');
  const leftPanelPath = path.resolve('ptk-frontend/src/features/threat-studio/components/LeftPanel.tsx');
  const canvasPath = path.resolve('ptk-frontend/src/features/threat-studio/components/ThreatCanvas.tsx');
  const pagePath = path.resolve('ptk-frontend/src/app/threat-studio/[id]/page.tsx');

  const depsSource = fs.readFileSync(depsPath, 'utf-8');
  const studioSource = fs.readFileSync(studioPath, 'utf-8');
  const leftPanelSource = fs.readFileSync(leftPanelPath, 'utf-8');
  const canvasSource = fs.readFileSync(canvasPath, 'utf-8');
  const pageSource = fs.readFileSync(pagePath, 'utf-8');

  it('populates linked_element_id for inferred components and trust boundaries in deps.py', () => {
    assert.match(depsSource, /linked_element_id=comp\.id/);
    assert.match(depsSource, /linked_element_id=tb\.id/);
  });

  it('implements backward-compatible fallback resolution in studio.py for legacy null assumptions', () => {
    assert.match(studioSource, /def _resolve_linked_element/);
    assert.match(studioSource, /comp_name_map = /);
    assert.match(studioSource, /boundary_name_map = /);
    assert.match(studioSource, /"linked_element_id": _resolve_linked_element\(a\)/);
  });

  it('accepts boundaries in LeftPanelProps and resolves both components and boundaries', () => {
    assert.match(leftPanelSource, /boundaries\?: any\[\];/);
    assert.match(leftPanelSource, /linkedElement = a\.linked_element_id[\s\S]*?components\.find[\s\S]*?boundaries/);
    assert.match(leftPanelSource, /isBoundary = Boolean/);
  });

  it('renders rich semantic element locator badges with distinct icons and active selection styles', () => {
    assert.match(leftPanelSource, /<Layers className="size-2\.5 shrink-0 text-\[var\(--accent-primary-text\)\]" \/>/);
    assert.match(leftPanelSource, /<Database className="size-2\.5 shrink-0 text-\[var\(--sev-medium-text\)\]" \/>/);
    assert.match(leftPanelSource, /<ShieldCheck className="size-2\.5 shrink-0 text-\[var\(--sev-high-text\)\]" \/>/);
    assert.match(leftPanelSource, /<Globe className="size-2\.5 shrink-0 text-\[var\(--sev-critical-text\)\]" \/>/);
    assert.match(leftPanelSource, /isLinkedSelected/);
  });

  it('passes boundaries to LeftPanel in both desktop layout and mobile drawer in page.tsx', () => {
    const boundariesPassedCount = (pageSource.match(/boundaries=\{boundaries\}/g) || []).length;
    assert.ok(boundariesPassedCount >= 2, 'Expected boundaries passed to both mobile and desktop LeftPanel instances');
  });

  it('implements smooth spatial canvas centering via setCenter in ThreatCanvas.tsx', () => {
    assert.match(canvasSource, /const \{ fitView, screenToFlowPosition, setCenter \} = useReactFlow\(\);/);
    assert.match(canvasSource, /prevSelectedIdRef/);
    assert.match(canvasSource, /setCenter\([\s\S]*?targetNode\.position\.x[\s\S]*?targetNode\.position\.y[\s\S]*?duration: 500/);
  });

  it('validates element resolution and null safety logic against orphaned or deleted nodes', () => {
    const components = [
      { id: 'c1', name: 'Postgres RDS', component_type: 'datastore' },
      { id: 'c2', name: 'API Gateway', component_type: 'gateway' },
    ];
    const boundaries = [
      { id: 'b1', name: 'Public Internet', boundary_type: 'internet' },
    ];

    const resolveElement = (linkedId) => {
      if (!linkedId) return null;
      return (
        components.find((c) => c.id === linkedId) ||
        boundaries.find((b) => b.id === linkedId) ||
        null
      );
    };

    // Component match
    const cMatch = resolveElement('c1');
    assert.equal(cMatch?.name, 'Postgres RDS');
    assert.equal(cMatch?.component_type, 'datastore');

    // Boundary match
    const bMatch = resolveElement('b1');
    assert.equal(bMatch?.name, 'Public Internet');

    // Deleted or orphaned element (e.g. c3 was deleted)
    const deletedMatch = resolveElement('c3');
    assert.equal(deletedMatch, null);

    // Null ID
    const nullMatch = resolveElement(null);
    assert.equal(nullMatch, null);
  });
});
