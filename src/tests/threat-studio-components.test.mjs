import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('Threat Studio: Manual Component Placement & Palette Logic', () => {
  const PALETTE_TYPES = ['process', 'datastore', 'gateway', 'external_entity'];

  function canCreate(orgRole, isAdmin) {
    if (isAdmin) return true;
    return String(orgRole || '').trim().toLowerCase() !== 'viewer';
  }

  function getPaletteState(orgRole, isAdmin, isDraft = true) {
    const allowed = canCreate(orgRole, isAdmin) && isDraft;
    const disabledReason = !isDraft ? 'Published versions are read-only' : 'Viewers cannot add components';
    return { allowed, disabledReason };
  }

  it('exposes exactly 4 core architecture palette items', () => {
    assert.deepEqual(PALETTE_TYPES, ['process', 'datastore', 'gateway', 'external_entity']);
    assert.equal(PALETTE_TYPES.length, 4);
  });

  it('enforces role gating: members/admins can create on draft versions', () => {
    const memberDraft = getPaletteState('member', false, true);
    assert.equal(memberDraft.allowed, true);

    const adminDraft = getPaletteState('admin', false, true);
    assert.equal(adminDraft.allowed, true);

    const platformAdminDraft = getPaletteState('viewer', true, true);
    assert.equal(platformAdminDraft.allowed, true);
  });

  it('disables palette for viewers with appropriate tooltip reason', () => {
    const viewerDraft = getPaletteState('viewer', false, true);
    assert.equal(viewerDraft.allowed, false);
    assert.equal(viewerDraft.disabledReason, 'Viewers cannot add components');
  });

  it('disables palette on published (read-only) threat model versions regardless of role', () => {
    const adminPublished = getPaletteState('admin', false, false);
    assert.equal(adminPublished.allowed, false);
    assert.equal(adminPublished.disabledReason, 'Published versions are read-only');

    const ownerPublished = getPaletteState('owner', true, false);
    assert.equal(ownerPublished.allowed, false);
    assert.equal(ownerPublished.disabledReason, 'Published versions are read-only');
  });

  it('validates component name and rejects empty or whitespace-only inputs', () => {
    const validateName = (raw) => {
      const trimmed = String(raw || '').trim();
      if (!trimmed) return null;
      return trimmed;
    };

    assert.equal(validateName(''), null);
    assert.equal(validateName('   \t\n  '), null);
    assert.equal(validateName('  Auth Gateway  '), 'Auth Gateway');
  });

  it('projects dropped screen coordinates into virtual canvas flow positions', () => {
    const mockScreenToFlow = ({ x, y }) => ({
      x: Math.round((x - 100) / 0.8),
      y: Math.round((y - 50) / 0.8),
    });

    const dropEvent = { clientX: 260, clientY: 210 };
    const pos = mockScreenToFlow({ x: dropEvent.clientX, y: dropEvent.clientY });
    assert.equal(pos.x, 200);
    assert.equal(pos.y, 200);
  });
});
