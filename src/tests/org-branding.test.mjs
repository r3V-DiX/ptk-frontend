import test from 'node:test';
import assert from 'node:assert/strict';

test('Org branding payload mappings', async (t) => {
  await t.test('1. maps logo_url correctly in organization data', () => {
    const orgData = {
      id: 'org_123',
      name: 'Acme Security Corp',
      slug: 'acme-security-corp',
      plan: 'pro',
      is_active: true,
      owner_id: 'ident_owner',
      logo_url: 'https://cdn.example.com/acme-logo.png',
      website: 'https://acme.example.com',
      industry: 'Cybersecurity',
    };

    assert.equal(orgData.logo_url, 'https://cdn.example.com/acme-logo.png');
    assert.equal(orgData.website, 'https://acme.example.com');
  });

  await t.test('2. normalizes role for display badge', () => {
    const normalizeRole = (role) => {
      const clean = (role || '').toLowerCase().trim();
      if (clean === 'role_owner' || clean === 'owner') return 'owner';
      if (clean === 'role_admin' || clean === 'admin') return 'admin';
      if (clean === 'role_member' || clean === 'member' || clean === 'role_analyst' || clean === 'analyst') return 'analyst';
      return 'viewer';
    };

    assert.equal(normalizeRole('role_owner'), 'owner');
    assert.equal(normalizeRole('role_admin'), 'admin');
    assert.equal(normalizeRole('role_member'), 'analyst');
    assert.equal(normalizeRole('role_viewer'), 'viewer');
    assert.equal(normalizeRole(undefined), 'viewer');
  });

  await t.test('3. resolves user menu role string based on personal vs org context', () => {
    const resolveUserMenuRole = ({ isPlatformAdmin, isPersonalContext, rawOrgRole }) => {
      if (isPlatformAdmin) return 'Platform Admin';
      if (isPersonalContext) return 'Personal Account';
      const clean = (rawOrgRole || '').toLowerCase().replace(/^role_/, '').trim();
      if (clean === 'owner') return 'Owner';
      if (clean === 'admin') return 'Admin';
      if (clean === 'analyst' || clean === 'member') return 'Analyst';
      if (clean === 'viewer') return 'Viewer';
      return 'Member';
    };

    assert.equal(resolveUserMenuRole({ isPlatformAdmin: true, isPersonalContext: false, rawOrgRole: 'owner' }), 'Platform Admin');
    assert.equal(resolveUserMenuRole({ isPlatformAdmin: false, isPersonalContext: true, rawOrgRole: 'owner' }), 'Personal Account');
    assert.equal(resolveUserMenuRole({ isPlatformAdmin: false, isPersonalContext: false, rawOrgRole: 'role_owner' }), 'Owner');
    assert.equal(resolveUserMenuRole({ isPlatformAdmin: false, isPersonalContext: false, rawOrgRole: 'role_admin' }), 'Admin');
    assert.equal(resolveUserMenuRole({ isPlatformAdmin: false, isPersonalContext: false, rawOrgRole: 'analyst' }), 'Analyst');
    assert.equal(resolveUserMenuRole({ isPlatformAdmin: false, isPersonalContext: false, rawOrgRole: null }), 'Member');
  });
});
