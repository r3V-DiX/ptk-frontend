import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

export function formatArchetype(archetype) {
  if (!archetype) return 'General Architecture';
  switch (archetype.toLowerCase()) {
    case 'three_tier_web':
      return '3-Tier Web App';
    case 'cloud_native_microservices':
      return 'Cloud-Native Microservices';
    case 'iot_embedded_device':
      return 'IoT / Embedded Device';
    case 'enterprise_corporate_ad':
      return 'Enterprise AD / Corporate';
    default:
      return archetype
        .replace(/[_-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

function canCreate(orgRole, isAdmin) {
  if (isAdmin) return true;
  return String(orgRole || '').trim().toLowerCase() !== 'viewer';
}

function canLinkTarget(orgRole, isAdmin) {
  return canCreate(orgRole, isAdmin);
}

function canVerify(orgRole, isAdmin, isOwner) {
  if (isAdmin || isOwner) return true;
  const role = String(orgRole || '').trim().toLowerCase();
  return role === 'owner' || role === 'admin';
}

function canPublish(orgRole, isAdmin, isOwner) {
  return canVerify(orgRole, isAdmin, isOwner);
}

describe('Threat Studio: Header & Metadata UX Polish', () => {
  it('formats archetype keys into human-readable, executive architecture titles', () => {
    assert.equal(formatArchetype('three_tier_web'), '3-Tier Web App');
    assert.equal(formatArchetype('cloud_native_microservices'), 'Cloud-Native Microservices');
    assert.equal(formatArchetype('iot_embedded_device'), 'IoT / Embedded Device');
    assert.equal(formatArchetype('enterprise_corporate_ad'), 'Enterprise AD / Corporate');
    assert.equal(formatArchetype('custom_hybrid_cloud'), 'Custom Hybrid Cloud');
    assert.equal(formatArchetype(''), 'General Architecture');
    assert.equal(formatArchetype(undefined), 'General Architecture');
  });

  it('enforces role gating for target linking and snapshot publishing', () => {
    // Viewer
    assert.equal(canLinkTarget('viewer', false), false, 'Viewer cannot link target');
    assert.equal(canPublish('viewer', false, false), false, 'Viewer cannot publish version');

    // Analyst / Member
    assert.equal(canLinkTarget('member', false), true, 'Member can link target');
    assert.equal(canPublish('member', false, false), false, 'Member cannot publish snapshot');

    // Admin
    assert.equal(canLinkTarget('admin', true), true, 'Admin can link target');
    assert.equal(canPublish('admin', true, false), true, 'Admin can publish snapshot');

    // Owner
    assert.equal(canLinkTarget('owner', false), true, 'Owner can link target');
    assert.equal(canPublish('owner', false, true), true, 'Owner can publish snapshot');
  });

  it('formats target scope labels cleanly when linked vs unlinked', () => {
    const getTargetDisplay = (target) => {
      if (!target) return 'Link Target';
      return target.name || target.host;
    };

    assert.equal(getTargetDisplay(null), 'Link Target');
    assert.equal(getTargetDisplay({ id: 't1', host: 'api.example.com', name: null }), 'api.example.com');
    assert.equal(getTargetDisplay({ id: 't2', host: 'app.example.com', name: 'Core API' }), 'Core API');
  });

  it('generates version badges with distinction between Draft and Locked baselines', () => {
    const getVersionBadge = (version) => {
      const num = version.version_num ?? 1;
      const status = version.is_draft ? '(Draft)' : '(Locked)';
      return `v${num} ${status}`;
    };

    assert.equal(getVersionBadge({ version_num: 1, is_draft: true }), 'v1 (Draft)');
    assert.equal(getVersionBadge({ version_num: 1, is_draft: false }), 'v1 (Locked)');
    assert.equal(getVersionBadge({ version_num: 2, is_draft: true }), 'v2 (Draft)');
  });
});
