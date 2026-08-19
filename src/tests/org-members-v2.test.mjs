// src/tests/org-members-v2.test.mjs
// FE-V2-ORGS-MEMBERS-1 & FE-V2-ORGS-INVITATIONS-1: Organization Members & Invitations V2 Migration Test Suite

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Load files for static and functional audit
const rootDir = process.cwd();
const apiConfigPath = path.join(rootDir, 'src/config/api.config.ts');
const orgServicePath = path.join(rootDir, 'src/features/orgs/services/org.service.ts');
const orgMembersTabPath = path.join(rootDir, 'src/features/orgs/components/OrgMembersTab.tsx');
const useOrgMembersPath = path.join(rootDir, 'src/features/orgs/hooks/use-org-members.ts');
const joinPagePath = path.join(rootDir, 'src/app/join/page.tsx');
const findingAssigneePath = path.join(rootDir, 'src/components/findings/FindingAssigneeControl.tsx');

const apiConfigSource = fs.readFileSync(apiConfigPath, 'utf8');
const orgServiceSource = fs.readFileSync(orgServicePath, 'utf8');
const orgMembersTabSource = fs.readFileSync(orgMembersTabPath, 'utf8');
const useOrgMembersSource = fs.readFileSync(useOrgMembersPath, 'utf8');
const joinPageSource = fs.readFileSync(joinPagePath, 'utf8');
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

// ─── 2. V2 Invitations API Configuration & Verification (FE-V2-ORGS-INVITATIONS-1) ──

test('6. V2 CREATE invitation endpoint matches /api/v2/organizations/{org_id}/invitations', () => {
  assert.ok(apiConfigSource.includes('INVITATIONS_V2: {'), 'INVITATIONS_V2 namespace must exist in api.config.ts');
  assert.ok(apiConfigSource.includes('CREATE: (orgId: string) =>'), 'CREATE endpoint builder must exist');
  assert.ok(apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(orgId)}/invitations'), 'CREATE must build /api/v2/organizations/{org_id}/invitations with encoded orgId');
});

test('7. V2 LIST invitation endpoint matches /api/v2/organizations/{org_id}/invitations with pagination', () => {
  assert.ok(apiConfigSource.includes('LIST: (orgId: string, limit = 50, offset = 0, status?: string) =>'), 'LIST builder must support limit, offset, status');
  assert.ok(apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(orgId)}/invitations?limit='), 'LIST must target /api/v2/organizations/{org_id}/invitations with query parameters');
});

test('8. V2 REVOKE invitation endpoint matches DELETE /api/v2/organizations/{org_id}/invitations/{invite_id}', () => {
  assert.ok(apiConfigSource.includes('REVOKE: (orgId: string, inviteId: string) =>'), 'REVOKE builder must exist');
  assert.ok(apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(orgId)}/invitations/${encodeURIComponent(inviteId)}'), 'REVOKE must encode both orgId and inviteId');
});

test('9. V2 RESEND invitation endpoint matches POST /api/v2/organizations/{org_id}/invitations/{invite_id}/resend', () => {
  assert.ok(apiConfigSource.includes('RESEND: (orgId: string, inviteId: string) =>'), 'RESEND builder must exist');
  assert.ok(apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(orgId)}/invitations/${encodeURIComponent(inviteId)}/resend'), 'RESEND must encode both orgId and inviteId');
});

test('10. V2 PREVIEW invitation endpoint matches GET /api/v2/invitations/preview?token={raw_token}', () => {
  assert.ok(apiConfigSource.includes('PREVIEW: (token: string) =>'), 'PREVIEW builder must exist');
  assert.ok(apiConfigSource.includes('/api/v2/invitations/preview?token=${encodeURIComponent(token)}'), 'PREVIEW must encode token in query string');
});

test('11. V2 ACCEPT invitation endpoint matches POST /api/v2/invitations/accept', () => {
  assert.ok(apiConfigSource.includes("ACCEPT: '/api/v2/invitations/accept'"), 'ACCEPT endpoint must point to /api/v2/invitations/accept');
});

test('12. V2 DECLINE invitation endpoint matches POST /api/v2/invitations/decline', () => {
  assert.ok(apiConfigSource.includes("DECLINE: '/api/v2/invitations/decline'"), 'DECLINE endpoint must point to /api/v2/invitations/decline');
});

// ─── 3. Legacy V1 Elimination & Static Audit ───────────────────────────────────

test('13. No active V1 invitation references remain in application code', () => {
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/${id}/invite'), 'V1 /invite must be removed from api.config.ts');
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/${id}/invitations'), 'V1 /invitations must be removed from api.config.ts');
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/invitations/preview'), 'V1 preview must be removed from api.config.ts');
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/invitations/accept'), 'V1 accept must be removed from api.config.ts');
  assert.ok(!orgServiceSource.includes('API_ENDPOINTS.ORGS.INVITE'), 'No V1 ORGS.INVITE calls in orgService');
  assert.ok(!orgServiceSource.includes('API_ENDPOINTS.ORGS.INVITATIONS'), 'No V1 ORGS.INVITATIONS calls in orgService');
  assert.ok(!orgServiceSource.includes('API_ENDPOINTS.ORGS.REVOKE_INVITATION'), 'No V1 ORGS.REVOKE_INVITATION calls in orgService');
  assert.ok(!orgServiceSource.includes('API_ENDPOINTS.ORGS.RESEND_INVITATION'), 'No V1 ORGS.RESEND_INVITATION calls in orgService');
  assert.ok(!orgServiceSource.includes('API_ENDPOINTS.ORGS.PREVIEW_INVITATION'), 'No V1 ORGS.PREVIEW_INVITATION calls in orgService');
  assert.ok(!orgServiceSource.includes('API_ENDPOINTS.ORGS.ACCEPT_INVITATION'), 'No V1 ORGS.ACCEPT_INVITATION calls in orgService');
});

test('14. No active V1 member-list / update / delete calls in primary member components', () => {
  assert.ok(orgMembersTabSource.includes('useOrgMembers(org?.id)'), 'OrgMembersTab must call useOrgMembers hook');
  assert.ok(!orgMembersTabSource.includes('/api/v1/organizations/${org.id}/members'), 'No raw V1 member URL in OrgMembersTab');
  assert.ok(!orgMembersTabSource.includes('/api/v1/organizations/${org_id}/members/'), 'No raw V1 role update URL in OrgMembersTab');
});

// ─── 4. Role Mapping & Data Normalization ──────────────────────────────────────

test('15. Role ID mapping correctly maps role_admin, role_member, and role_viewer', () => {
  assert.ok(orgServiceSource.includes("mapRoleToV2RoleId"), 'orgService must export mapRoleToV2RoleId');
  assert.ok(orgServiceSource.includes("mapV2RoleIdToRole"), 'orgService must export mapV2RoleIdToRole');
  assert.ok(orgServiceSource.includes("ADMIN:   'role_admin'"), 'V2_ROLE_MAP must map ADMIN to role_admin');
  assert.ok(orgServiceSource.includes("ANALYST: 'role_member'"), 'V2_ROLE_MAP must map ANALYST to role_member');
  assert.ok(orgServiceSource.includes("VIEWER:  'role_viewer'"), 'V2_ROLE_MAP must map VIEWER to role_viewer');
});

test('16. target_email is normalized to email in service layer', () => {
  assert.ok(orgServiceSource.includes('email: item.target_email || item.email'), 'listInvitations must normalize target_email to email');
  assert.ok(orgServiceSource.includes('target_email: targetEmail'), 'previewInvitation must populate target_email');
  assert.ok(orgServiceSource.includes('email: targetEmail'), 'previewInvitation must populate email');
});

// ─── 5. Tenant Safety, Cache Isolation & Query Keys ──────────────────────────

test('17. Query keys strictly contain orgId for invitation and member cache isolation', () => {
  assert.ok(useOrgMembersSource.includes("list: (orgId: string | null | undefined) => ['organization-members', orgId]"), 'Query key list must include orgId');
  assert.ok(useOrgMembersSource.includes("invitations: (orgId: string | null | undefined) => ['organization-invitations', orgId]"), 'Query key invitations must include orgId');
});

test('18. Invitation query is disabled when orgId is missing or falsy', () => {
  assert.ok(useOrgMembersSource.includes('enabled: Boolean(orgId) && canManage'), 'useOrgInvitations must be disabled when orgId is falsy or canManage is false');
});

test('19. Mutations invalidate tenant-scoped invitation cache', () => {
  assert.ok(useOrgMembersSource.includes('queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.invitations(orgId) });'), 'useInviteMember/revoke/resend/decline must invalidate invitations cache');
  assert.ok(useOrgMembersSource.includes('useDeclineInvitation'), 'useDeclineInvitation hook must exist');
});

// ─── 6. Public Invitee & Join Page Flow (/join?token=...) ─────────────────────

test('20. Join page supports public preview, authenticated accept, email mismatch, and decline', () => {
  assert.ok(joinPageSource.includes('orgService.previewInvitation(token)'), 'Join page must fetch preview');
  assert.ok(joinPageSource.includes('orgService.acceptInvitation(token)'), 'Join page must handle acceptance');
  assert.ok(joinPageSource.includes('orgService.declineInvitation(token)'), 'Join page must handle decline');
  assert.ok(joinPageSource.includes("state === 'declined'"), 'Join page must handle declined state');
  assert.ok(joinPageSource.includes('invitedEmail'), 'Join page must use normalized invitedEmail');
  assert.ok(!joinPageSource.includes('localStorage.setItem'), 'Join page must never persist token to localStorage');
  assert.ok(!joinPageSource.includes('sessionStorage.setItem'), 'Join page must never persist token to sessionStorage');
});

// ─── 7. FindingAssigneeControl Integration ────────────────────────────────────

test('21. FindingAssigneeControl consumes V2 member model seamlessly', () => {
  assert.ok(findingAssigneeSource.includes('orgService.listMembers(orgId)'), 'FindingAssigneeControl must call orgService.listMembers');
  assert.ok(findingAssigneeSource.includes('all.filter(m => m.is_active)'), 'FindingAssigneeControl filters by is_active');
  assert.ok(findingAssigneeSource.includes('displayName(m.user_name, m.user_email)'), 'FindingAssigneeControl handles user_name and user_email safely');
  assert.ok(findingAssigneeSource.includes('m.user_id'), 'FindingAssigneeControl assigns by user_id');
});
