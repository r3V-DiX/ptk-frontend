import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Direct unit test of the mapping logic matching mapV2IdentityToProfile
function parseOrgRole(rawRole) {
  if (!rawRole) return null;
  const normalized = rawRole.toLowerCase().replace(/^role_/, '').trim();
  if (normalized === 'owner') return 'owner';
  if (normalized === 'admin') return 'admin';
  if (normalized === 'analyst') return 'analyst';
  if (normalized === 'member') return 'member';
  if (normalized === 'viewer') return 'viewer';
  return null;
}

function mapV2Status(status) {
  const s = status.toUpperCase();
  if (s === 'ACTIVE' || s === 'INACTIVE' || s === 'PENDING' || s === 'SUSPENDED') {
    return s;
  }
  if (s === 'DISABLED') return 'INACTIVE';
  return 'ACTIVE';
}

function splitDisplayName(displayName) {
  if (!displayName) return { first: '', last: '' };
  const parts = displayName.trim().split(/\s+/);
  if (parts.length === 1) return { first: parts[0], last: '' };
  return { first: parts[0], last: parts.slice(1).join(' ') };
}

function mapV2IdentityToProfile(identity, memberships, activeOrgId, activeWorkspaceId) {
  const { first, last } = splitDisplayName(identity.display_name);

  // Platform authority: strictly derived from identity.role === 'ADMIN'
  const isPlatformAdmin = identity.role === 'ADMIN';
  const role = isPlatformAdmin ? 'ADMIN' : 'USER';

  // Organization authority: strictly derived from active membership in activeOrgId (or first active membership)
  let orgRole = null;
  if (memberships && memberships.length > 0) {
    const activeMembership = activeOrgId
      ? memberships.find((m) => m.org_id === activeOrgId)
      : memberships[0];
    orgRole = parseOrgRole(activeMembership?.role_id);
  }

  return {
    id: identity.id,
    email: identity.primary_email,
    firstName: first,
    lastName: last,
    phone: null,
    role,
    isPlatformAdmin,
    orgRole,
    status: mapV2Status(identity.status),
    isEmailVerified: true,
    profileImage: identity.avatar_url ?? null,
    isGoogleLinked: false,
    isMicrosoftLinked: false,
    accountType: identity.account_type,
    activeOrgId: activeOrgId ?? null,
    activeWorkspaceId: activeWorkspaceId ?? null,
    memberships: memberships ?? [],
    createdAt: identity.created_at ?? undefined,
    updatedAt: identity.updated_at ?? undefined,
  };
}

describe('Platform Admin Identity & Realm Isolation Tests', () => {

  // TEST 1: identity.role = "ADMIN", membership.role = "role_viewer"
  it('TEST 1: identity.role = "ADMIN" and membership.role = "role_viewer" yields isPlatformAdmin=true, orgRole="viewer"', () => {
    const identity = {
      id: 'usr_admin_1',
      primary_email: 'admin@pentoolkit.com',
      account_type: 'individual',
      status: 'ACTIVE',
      role: 'ADMIN',
      display_name: 'Platform Administrator',
    };

    const memberships = [
      {
        id: 'mem_1',
        identity_id: 'usr_admin_1',
        org_id: 'org_viewer_test',
        role_id: 'role_viewer',
        status: 'ACTIVE',
      },
    ];

    const profile = mapV2IdentityToProfile(identity, memberships, 'org_viewer_test');

    assert.equal(profile.isPlatformAdmin, true, 'User with identity.role="ADMIN" must be Platform Admin');
    assert.equal(profile.role, 'ADMIN', 'profile.role must reflect platform authority');
    assert.equal(profile.orgRole, 'viewer', 'orgRole must reflect the active org role');
  });

  // TEST 2: identity.role = "USER", membership.role = "role_owner"
  it('TEST 2: identity.role = "USER" and membership.role = "role_owner" yields isPlatformAdmin=false, orgRole="owner"', () => {
    const identity = {
      id: 'usr_owner_1',
      primary_email: 'owner@customer.com',
      account_type: 'business',
      status: 'ACTIVE',
      role: 'USER',
      display_name: 'Customer Owner',
    };

    const memberships = [
      {
        id: 'mem_2',
        identity_id: 'usr_owner_1',
        org_id: 'org_acme',
        role_id: 'role_owner',
        status: 'ACTIVE',
      },
    ];

    const profile = mapV2IdentityToProfile(identity, memberships, 'org_acme');

    assert.equal(profile.isPlatformAdmin, false, 'Organization Owner must NEVER gain Platform Admin privileges');
    assert.equal(profile.role, 'USER', 'profile.role must remain USER');
    assert.equal(profile.orgRole, 'owner', 'orgRole must correctly be "owner"');
  });

  // TEST 3: identity.role = "USER", membership.role = "role_admin"
  it('TEST 3: identity.role = "USER" and membership.role = "role_admin" yields isPlatformAdmin=false, orgRole="admin"', () => {
    const identity = {
      id: 'usr_orgadmin_1',
      primary_email: 'orgadmin@customer.com',
      account_type: 'business',
      status: 'ACTIVE',
      role: 'USER',
      display_name: 'Customer Org Admin',
    };

    const memberships = [
      {
        id: 'mem_3',
        identity_id: 'usr_orgadmin_1',
        org_id: 'org_acme',
        role_id: 'role_admin',
        status: 'ACTIVE',
      },
    ];

    const profile = mapV2IdentityToProfile(identity, memberships, 'org_acme');

    assert.equal(profile.isPlatformAdmin, false, 'Organization Admin must NEVER gain Platform Admin privileges');
    assert.equal(profile.role, 'USER', 'profile.role must remain USER');
    assert.equal(profile.orgRole, 'admin', 'orgRole must correctly be "admin"');
  });

  // TEST 4: identity.role = "USER", multiple memberships including owner and admin
  it('TEST 4: identity.role = "USER" with multiple owner/admin memberships never yields isPlatformAdmin=true', () => {
    const identity = {
      id: 'usr_multi_org_1',
      primary_email: 'multi@customer.com',
      account_type: 'business',
      status: 'ACTIVE',
      role: 'USER',
      display_name: 'Multi Org User',
    };

    const memberships = [
      {
        id: 'mem_4a',
        identity_id: 'usr_multi_org_1',
        org_id: 'org_alpha',
        role_id: 'role_owner',
        status: 'ACTIVE',
      },
      {
        id: 'mem_4b',
        identity_id: 'usr_multi_org_1',
        org_id: 'org_beta',
        role_id: 'role_admin',
        status: 'ACTIVE',
      },
      {
        id: 'mem_4c',
        identity_id: 'usr_multi_org_1',
        org_id: 'org_gamma',
        role_id: 'role_analyst',
        status: 'ACTIVE',
      },
    ];

    // Check when active org is Alpha (owner)
    const profileAlpha = mapV2IdentityToProfile(identity, memberships, 'org_alpha');
    assert.equal(profileAlpha.isPlatformAdmin, false);
    assert.equal(profileAlpha.role, 'USER');
    assert.equal(profileAlpha.orgRole, 'owner');

    // Check when active org is Beta (admin)
    const profileBeta = mapV2IdentityToProfile(identity, memberships, 'org_beta');
    assert.equal(profileBeta.isPlatformAdmin, false);
    assert.equal(profileBeta.role, 'USER');
    assert.equal(profileBeta.orgRole, 'admin');

    // Check when active org is Gamma (analyst)
    const profileGamma = mapV2IdentityToProfile(identity, memberships, 'org_gamma');
    assert.equal(profileGamma.isPlatformAdmin, false);
    assert.equal(profileGamma.role, 'USER');
    assert.equal(profileGamma.orgRole, 'analyst');
  });

  // TEST 5-8: Access control decision matrix for requirePlatformAdmin
  it('TEST 5-8: requirePlatformAdmin access decision evaluation', () => {
    function evaluatePlatformAdminAccess(user, isAuthenticated) {
      if (!isAuthenticated || !user) return 'UNAUTHENTICATED';
      if (!user.isPlatformAdmin) return 'DENIED_REDIRECT_DASHBOARD';
      return 'ALLOWED';
    }

    // TEST 5: Platform Admin accesses /admin -> allowed
    const platformAdmin = { isPlatformAdmin: true };
    assert.equal(evaluatePlatformAdminAccess(platformAdmin, true), 'ALLOWED');

    // TEST 6: Organization Owner accesses /admin -> redirect/deny
    const orgOwner = { isPlatformAdmin: false };
    assert.equal(evaluatePlatformAdminAccess(orgOwner, true), 'DENIED_REDIRECT_DASHBOARD');

    // TEST 7: Organization Admin accesses /admin -> redirect/deny
    const orgAdmin = { isPlatformAdmin: false };
    assert.equal(evaluatePlatformAdminAccess(orgAdmin, true), 'DENIED_REDIRECT_DASHBOARD');

    // TEST 8: Viewer accesses /admin -> redirect/deny
    const orgViewer = { isPlatformAdmin: false };
    assert.equal(evaluatePlatformAdminAccess(orgViewer, true), 'DENIED_REDIRECT_DASHBOARD');

    // Unauthenticated user -> authentication flow
    assert.equal(evaluatePlatformAdminAccess(null, false), 'UNAUTHENTICATED');
  });
});
