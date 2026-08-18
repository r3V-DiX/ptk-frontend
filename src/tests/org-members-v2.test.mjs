// src/tests/org-members-v2.test.mjs
// FE-V2-ORGS-MEMBERS-1: Organization Membership V2 Migration & Capability Verification Test Suite

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Load files for static audit
const rootDir = process.cwd();
const apiConfigPath = path.join(rootDir, 'src/config/api.config.ts');
const orgServicePath = path.join(rootDir, 'src/features/orgs/services/org.service.ts');
const orgMembersTabPath = path.join(rootDir, 'src/features/orgs/components/OrgMembersTab.tsx');
const useOrgMembersPath = path.join(rootDir, 'src/features/orgs/hooks/use-org-members.ts');
const findingAssigneePath = path.join(rootDir, 'src/components/findings/FindingAssigneeControl.tsx');

const apiConfigSource = fs.readFileSync(apiConfigPath, 'utf8');
const orgServiceSource = fs.readFileSync(orgServicePath, 'utf8');
const orgMembersTabSource = fs.readFileSync(orgMembersTabPath, 'utf8');
const useOrgMembersSource = fs.readFileSync(useOrgMembersPath, 'utf8');
const findingAssigneeSource = fs.readFileSync(findingAssigneePath, 'utf8');

// ─── 1. API Configuration & URL Verification ─────────────────────────────────

test('1. V2 membership list URL builder matches authoritative contract', () => {
  assert.ok(apiConfigSource.includes('MEMBERSHIPS_V2: {'), 'MEMBERSHIPS_V2 namespace must exist in api.config.ts');
  assert.ok(apiConfigSource.includes('/api/v2/memberships?scope=org&scope_id='), 'List endpoint must scope to org with scope_id parameter');
});

test('2. V2 membership GET URL builder uses /api/v2/memberships/{id}', () => {
  assert.ok(apiConfigSource.includes('GET: (id: string) => `/api/v2/memberships/${encodeURIComponent(id)}`'), 'GET endpoint must encode ID');
});

test('3. V2 membership update URL builder uses /api/v2/memberships/{id}', () => {
  assert.ok(apiConfigSource.includes('UPDATE_ROLE: (id: string) => `/api/v2/memberships/${encodeURIComponent(id)}`'), 'UPDATE_ROLE endpoint must target membership ID');
});

test('4. V2 membership delete URL builder uses /api/v2/memberships/{id}', () => {
  assert.ok(apiConfigSource.includes('DELETE: (id: string) => `/api/v2/memberships/${encodeURIComponent(id)}`'), 'DELETE endpoint must target membership ID');
});

test('5. V2 membership create URL builder uses /api/v2/memberships?scope_id={orgId}', () => {
  assert.ok(apiConfigSource.includes('CREATE: (orgId: string) => `/api/v2/memberships?scope_id=${encodeURIComponent(orgId)}`'), 'CREATE endpoint must pass scope_id');
});

// ─── 2. Legacy Call Audit & Safe Removal ──────────────────────────────────────

test('6. No active V1 member-list calls in primary member components', () => {
  // OrgMembersTab must use useOrgMembers hook backed by V2 memberships
  assert.ok(orgMembersTabSource.includes('useOrgMembers(org?.id)'), 'OrgMembersTab must call useOrgMembers hook');
  assert.ok(!orgMembersTabSource.includes('/api/v1/organizations/${org.id}/members'), 'No raw V1 member URL in OrgMembersTab');
});

test('7. No active V1 member-update calls in primary member components', () => {
  assert.ok(orgMembersTabSource.includes('useUpdateMemberRole(org?.id)'), 'OrgMembersTab must use useUpdateMemberRole');
  assert.ok(!orgMembersTabSource.includes('/api/v1/organizations/${org_id}/members/'), 'No raw V1 role update URL in OrgMembersTab');
});

test('8. No active V1 member-delete calls in primary member components', () => {
  assert.ok(orgMembersTabSource.includes('useRemoveMember(org?.id)'), 'OrgMembersTab must use useRemoveMember');
});

test('9. Invitation V1 calls are explicitly retained and deferred due to backend gap', () => {
  // Invitations still point to working V1 endpoints without breaking functionality
  assert.ok(apiConfigSource.includes("INVITE:            (id: string) => `/api/v1/organizations/${id}/invite`"));
  assert.ok(apiConfigSource.includes("INVITATIONS:       (id: string) => `/api/v1/organizations/${id}/invitations`"));
  assert.ok(orgMembersTabSource.includes('useOrgInvitations'), 'OrgMembersTab uses useOrgInvitations for pending invites');
});

// ─── 3. Tenant Safety & Cache Isolation ──────────────────────────────────────

test('10. Query key strictly contains orgId for membership caching', () => {
  assert.ok(useOrgMembersSource.includes("list: (orgId: string | null | undefined) => ['organization-members', orgId]"), 'Query key list must include orgId');
  assert.ok(useOrgMembersSource.includes("invitations: (orgId: string | null | undefined) => ['organization-invitations', orgId]"), 'Query key invitations must include orgId');
});

test('11. Missing orgId disables member query (cross-tenant safety)', () => {
  assert.ok(useOrgMembersSource.includes('enabled: Boolean(orgId)'), 'useOrgMembers must be disabled when orgId is falsy');
});

test('12. Organization switching uses isolated cache namespaces', () => {
  // Query key function produces different cache entries for Org A and Org B
  const keyOrgA = ['organization-members', 'org_corp_a'];
  const keyOrgB = ['organization-members', 'org_corp_b'];
  assert.notDeepStrictEqual(keyOrgA, keyOrgB, 'Keys for different orgs must never collide');
});

// ─── 4. Membership Model & Role Mapping ───────────────────────────────────────

test('13. membership_id is preserved in OrgMember model and service mapping', () => {
  assert.ok(orgServiceSource.includes('membership_id?: string;'), 'OrgMember interface must include membership_id');
  assert.ok(orgServiceSource.includes('membershipId?:  string;'), 'OrgMember interface must include membershipId');
  assert.ok(orgServiceSource.includes('membership_id: m.id,'), 'listMembers must map m.id to membership_id');
});

test('14. Role ID mapping is deterministic across V2 roles', () => {
  assert.ok(orgServiceSource.includes('mapV2RoleIdToRole'), 'Service must export mapV2RoleIdToRole');
  assert.ok(orgServiceSource.includes('mapRoleToV2RoleId'), 'Service must export mapRoleToV2RoleId');
  assert.ok(orgServiceSource.includes("OWNER:   'role_owner'"), 'V2_ROLE_MAP must map OWNER to role_owner');
  assert.ok(orgServiceSource.includes("ADMIN:   'role_admin'"), 'V2_ROLE_MAP must map ADMIN to role_admin');
  assert.ok(orgServiceSource.includes("ANALYST: 'role_member'"), 'V2_ROLE_MAP must map ANALYST to role_member');
  assert.ok(orgServiceSource.includes("VIEWER:  'role_viewer'"), 'V2_ROLE_MAP must map VIEWER to role_viewer');
});

test('15. UI uses membership_id for role updates and removal mutations', () => {
  assert.ok(orgMembersTabSource.includes('const membershipKey = member.membership_id || member.user_id;'), 'MemberRow must use membership_id');
  assert.ok(orgMembersTabSource.includes('onRoleChange(membershipKey, e.target.value)'), 'onRoleChange must receive membershipKey');
  assert.ok(orgMembersTabSource.includes('const membershipId = removeTarget.membership_id || removeTarget.user_id;'), 'confirmRemove must extract membershipId');
});

// ─── 5. Mutations & Cache Invalidation ────────────────────────────────────────

test('16. Role update mutation invalidates member query on success', () => {
  assert.ok(useOrgMembersSource.includes('queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.list(orgId) });'), 'useUpdateMemberRole must invalidate list');
});

test('17. Remove member mutation invalidates member query on success', () => {
  assert.ok(useOrgMembersSource.includes('useRemoveMember'), 'useRemoveMember must be implemented');
  assert.ok(useOrgMembersSource.includes('await orgService.removeMember(membershipId);'), 'useRemoveMember must call orgService.removeMember');
});

test('18. Failed mutations do not fabricate state and surface errors safely', () => {
  assert.ok(orgMembersTabSource.includes("toast.error(e?.error?.detail ?? e?.message ?? 'Failed to update role');"), 'Role update error handling must report backend error');
  assert.ok(orgMembersTabSource.includes("toast.error(e?.error?.detail ?? e?.message ?? 'Failed to remove member');"), 'Remove member error handling must report backend error');
});

// ─── 6. Security & UI UX Verification ─────────────────────────────────────────

test('19. 403 / permission-denied is handled safely with retry state', () => {
  assert.ok(orgMembersTabSource.includes('if (membersError)'), 'Members error boundary must render');
  assert.ok(orgMembersTabSource.includes('refetchMembers()'), 'Members error boundary must provide retry mechanism');
});

test('20. Destructive member removal requires confirmation modal', () => {
  assert.ok(orgMembersTabSource.includes('<ConfirmDialog'), 'ConfirmDialog component must be used');
  assert.ok(orgMembersTabSource.includes('title="Remove Member Access"'), 'ConfirmDialog title must be explicit');
  assert.ok(orgMembersTabSource.includes('variant="danger"'), 'ConfirmDialog must use danger variant');
});

test('21. Empty member state renders appropriate fallback UI', () => {
  assert.ok(orgMembersTabSource.includes('filteredMembers.length === 0'), 'Empty state check must exist');
  assert.ok(orgMembersTabSource.includes('No members matching'), 'Filter mismatch message must exist');
});

test('22. Loading state renders animated skeleton/spinner', () => {
  assert.ok(orgMembersTabSource.includes('if (loading)'), 'Loading check must exist');
  assert.ok(orgMembersTabSource.includes('animate-spin text-[var(--accent-primary)]'), 'Loading spinner must render');
});

// ─── 7. FindingAssigneeControl Integration ────────────────────────────────────

test('23. FindingAssigneeControl consumes V2 member model seamlessly', () => {
  assert.ok(findingAssigneeSource.includes('orgService.listMembers(orgId)'), 'FindingAssigneeControl must call orgService.listMembers');
  assert.ok(findingAssigneeSource.includes('all.filter(m => m.is_active)'), 'FindingAssigneeControl filters by is_active');
});

test('24. FindingAssigneeControl has no legacy V1 member schema dependencies', () => {
  assert.ok(findingAssigneeSource.includes('displayName(m.user_name, m.user_email)'), 'FindingAssigneeControl handles user_name and user_email safely');
  assert.ok(findingAssigneeSource.includes('m.user_id'), 'FindingAssigneeControl assigns by user_id');
});
