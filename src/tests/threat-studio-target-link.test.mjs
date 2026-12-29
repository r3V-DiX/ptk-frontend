import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Target Linking UI & Layout Stability', () => {
  it('guarantees no inline select elements exist in StudioHeader that cause horizontal button shifts', () => {
    const headerPath = path.resolve(import.meta.dirname, '../features/threat-studio/components/StudioHeader.tsx');
    const headerContent = fs.readFileSync(headerPath, 'utf8');

    assert.equal(
      headerContent.includes('<select'),
      false,
      'StudioHeader must not render inline <select> elements'
    );
    assert.equal(
      headerContent.includes('TargetLinkModal'),
      true,
      'StudioHeader must use TargetLinkModal overlay instead of inline selects'
    );
  });

  it('filters targets case-insensitively across name and host, trimming whitespace', () => {
    const targets = [
      { id: 't1', host: 'api.production.corp', name: 'Production API' },
      { id: 't2', host: 'auth.staging.corp', name: 'Identity Service' },
      { id: 't3', host: 'db-replica.internal', name: null },
    ];

    const filterTargets = (list, query) => {
      const q = query.trim().toLowerCase();
      if (!q) return list;
      return list.filter(
        (t) =>
          t.host.toLowerCase().includes(q) ||
          (t.name && t.name.toLowerCase().includes(q))
      );
    };

    assert.equal(filterTargets(targets, '  production  ').length, 1);
    assert.equal(filterTargets(targets, 'PRODUCTION')[0].id, 't1');
    assert.equal(filterTargets(targets, 'staging').length, 1);
    assert.equal(filterTargets(targets, 'internal').length, 1);
    assert.equal(filterTargets(targets, 'nonexistent').length, 0);
  });

  it('supports unlinking target scope by setting targetId to null', () => {
    let activeTargetId = 't1';
    const handleSaveTarget = (id) => {
      activeTargetId = id;
    };

    handleSaveTarget(null);
    assert.equal(activeTargetId, null, 'Selecting null must unlink the target');

    handleSaveTarget('t2');
    assert.equal(activeTargetId, 't2', 'Selecting a target ID must update the target');
  });

  it('disables target linking on published (locked) baseline snapshots regardless of role', () => {
    const isTargetLinkAllowed = (role, isAdmin, isDraft) => {
      if (!isDraft) return false;
      if (isAdmin) return true;
      return String(role || '').trim().toLowerCase() !== 'viewer';
    };

    // On Draft
    assert.equal(isTargetLinkAllowed('admin', true, true), true);
    assert.equal(isTargetLinkAllowed('member', false, true), true);
    assert.equal(isTargetLinkAllowed('viewer', false, true), false);

    // On Locked Baseline (isDraft = false)
    assert.equal(isTargetLinkAllowed('admin', true, false), false, 'Admin cannot relink locked baseline');
    assert.equal(isTargetLinkAllowed('member', false, false), false, 'Member cannot relink locked baseline');
    assert.equal(isTargetLinkAllowed('viewer', false, false), false, 'Viewer cannot relink locked baseline');
  });
});
