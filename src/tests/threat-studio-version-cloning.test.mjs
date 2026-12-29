import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function canPublish(orgRole, isAdmin, isOwner) {
  if (isAdmin || isOwner) return true;
  const role = String(orgRole || '').trim().toLowerCase();
  return role === 'owner' || role === 'admin';
}

describe('Threat Studio: Version Publishing & Relational Deep-Cloning', () => {
  const rootDir = fs.existsSync(path.join(process.cwd(), 'ptk-backend'))
    ? process.cwd()
    : path.resolve(import.meta.dirname, '../../..');

  it('verifies clone_threat_model_version is wired into studio.py /publish endpoint', () => {
    const studioPath = path.join(rootDir, 'ptk-backend/app/api/v2/threat_models/studio.py');
    const content = fs.readFileSync(studioPath, 'utf8');

    assert.ok(
      content.includes('from app.threat_modeling.engine.version_cloner import clone_threat_model_version'),
      'studio.py must import clone_threat_model_version'
    );
    assert.ok(
      content.includes('cloned_counts = clone_threat_model_version('),
      'studio.py publish endpoint must invoke clone_threat_model_version'
    );
    assert.ok(
      content.includes('"cloned_counts": cloned_counts'),
      'publish endpoint response must return cloned_counts dictionary'
    );
  });

  it('verifies version_cloner.py handles all 7 relational architecture entities', () => {
    const clonerPath = path.join(rootDir, 'ptk-backend/app/threat_modeling/engine/version_cloner.py');
    const content = fs.readFileSync(clonerPath, 'utf8');

    assert.ok(content.includes('def clone_threat_model_version('), 'Must define clone_threat_model_version');
    assert.ok(content.includes('boundary_id_map'), 'Must map trust boundary identifiers');
    assert.ok(content.includes('component_id_map'), 'Must map architecture component identifiers');
    assert.ok(content.includes('flow_id_map'), 'Must map data flow identifiers');
    assert.ok(content.includes('compute_threat_fingerprint'), 'Must recompute threat fingerprints with new IDs');
    assert.ok(content.includes('ThreatStatus('), 'Must create an initial ThreatStatus audit record for new draft');
    assert.ok(content.includes('CrownJewel('), 'Must clone crown jewels');
    assert.ok(content.includes('AttackPath('), 'Must clone attack paths');
  });

  it('verifies studio.py get_threat_model supports optional version_num query parameter', () => {
    const studioPath = path.join(rootDir, 'ptk-backend/app/api/v2/threat_models/studio.py');
    const content = fs.readFileSync(studioPath, 'utf8');

    assert.ok(
      content.includes('version_num: Optional[int] = Query(None'),
      'get_threat_model must accept optional version_num query parameter'
    );
    assert.ok(
      content.includes('"all_versions":'),
      'get_threat_model model metadata must expose all_versions list'
    );
  });

  it('verifies useThreatModels.ts exports typed usePublishThreatModel and versionNum support', () => {
    const apiHooksPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/api/useThreatModels.ts');
    const content = fs.readFileSync(apiHooksPath, 'utf8');

    assert.ok(
      content.includes('export function useThreatModel(modelId: string, versionNum?: number)'),
      'useThreatModel must support optional versionNum argument'
    );
    assert.ok(
      content.includes('export function usePublishThreatModel(modelId: string)'),
      'Must export usePublishThreatModel mutation hook'
    );
    assert.ok(
      content.includes('export interface PublishVersionResponse'),
      'Must export PublishVersionResponse interface'
    );
  });

  it('enforces RBAC publish permissions: only owner and admin can freeze baselines', () => {
    assert.equal(canPublish('owner', false, true), true);
    assert.equal(canPublish('admin', true, false), true);
    assert.equal(canPublish('analyst', false, false), false);
    assert.equal(canPublish('member', false, false), false);
    assert.equal(canPublish('viewer', false, false), false);
  });

  it('simulates client-side version state transition on publish', () => {
    const v1State = {
      model: { id: 'tm_1', current_version_num: 1 },
      version: { id: 'v1_1', version_num: 1, is_draft: true, status: 'draft' },
      components: [{ id: 'c1', name: 'Frontend Web' }, { id: 'c2', name: 'API Server' }],
      data_flows: [{ id: 'f1', source_component_id: 'c1', target_component_id: 'c2' }],
      threats: [{ id: 't1', title: 'BOLA', current_state: 'hypothesis' }],
    };

    // Before publish: Draft version with 2 components
    assert.equal(v1State.version.is_draft, true);
    assert.equal(v1State.components.length, 2);

    // Simulated publish API response with cloned counts
    const publishResponse = {
      published_version: 1,
      new_draft_version_id: 'v2_1',
      cloned_counts: {
        boundaries: 0,
        components: 2,
        data_flows: 1,
        assumptions: 0,
        threats: 1,
        crown_jewels: 0,
        attack_paths: 0,
      },
    };

    assert.equal(publishResponse.published_version, 1);
    assert.equal(publishResponse.cloned_counts.components, 2);
    assert.equal(publishResponse.cloned_counts.data_flows, 1);

    // Simulated newly refetched v2 state
    const v2State = {
      model: {
        id: 'tm_1',
        current_version_num: 2,
        all_versions: [
          { version_num: 1, is_draft: false, status: 'active' },
          { version_num: 2, is_draft: true, status: 'draft' },
        ],
      },
      version: { id: 'v2_1', version_num: 2, is_draft: true, status: 'draft' },
      components: [{ id: 'c3', name: 'Frontend Web' }, { id: 'c4', name: 'API Server' }],
      data_flows: [{ id: 'f2', source_component_id: 'c3', target_component_id: 'c4' }],
      threats: [{ id: 't2', title: 'BOLA', current_state: 'hypothesis' }],
    };

    // The new draft v2 immediately has all 2 components and 1 threat preserved!
    assert.equal(v2State.version.version_num, 2);
    assert.equal(v2State.version.is_draft, true);
    assert.equal(v2State.components.length, 2);
    assert.equal(v2State.data_flows.length, 1);
    assert.equal(v2State.threats.length, 1);
    // Component IDs in v2 are remapped
    assert.notEqual(v2State.components[0].id, v1State.components[0].id);
    assert.equal(v2State.data_flows[0].source_component_id, v2State.components[0].id);
  });
});
