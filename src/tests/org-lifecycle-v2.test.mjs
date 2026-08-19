// src/tests/org-lifecycle-v2.test.mjs
// FE-V2-ORGS-LIFECYCLE-1: Organization Lifecycle V2 Migration & Parity Test Suite

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Load files for static and structural audit
const rootDir = process.cwd();
const apiConfigPath = path.join(rootDir, 'src/config/api.config.ts');
const orgServicePath = path.join(rootDir, 'src/features/orgs/services/org.service.ts');
const orgDangerTabPath = path.join(rootDir, 'src/features/orgs/components/OrgDangerTab.tsx');
const orgSettingsPagePath = path.join(rootDir, 'src/features/orgs/components/OrgSettingsPage.tsx');

const apiConfigSource = fs.readFileSync(apiConfigPath, 'utf8');
const orgServiceSource = fs.readFileSync(orgServicePath, 'utf8');
const orgDangerTabSource = fs.readFileSync(orgDangerTabPath, 'utf8');
const orgSettingsPageSource = fs.readFileSync(orgSettingsPagePath, 'utf8');

// ─── 1. API Configuration & URL Builder Verification (FIND-LC-03) ─────────────

test('1. V2 TRANSFER endpoint builder uses /api/v2/organizations/{id}/transfer-ownership', () => {
  assert.ok(apiConfigSource.includes('TRANSFER:'), 'TRANSFER route builder must exist in api.config.ts');
  assert.ok(
    apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(id)}/transfer-ownership'),
    'TRANSFER route must point to /api/v2/organizations/{id}/transfer-ownership with encoded id'
  );
});

test('2. V2 DELETE endpoint builder uses /api/v2/organizations/{id}', () => {
  assert.ok(apiConfigSource.includes('DELETE:'), 'DELETE route builder must exist in api.config.ts');
  assert.ok(
    apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(id)}'),
    'DELETE route must point to /api/v2/organizations/{id} with encoded id'
  );
});

test('3. V2 LEAVE endpoint builder uses /api/v2/organizations/{id}/leave', () => {
  assert.ok(apiConfigSource.includes('LEAVE:'), 'LEAVE route builder must exist in api.config.ts');
  assert.ok(
    apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(id)}/leave'),
    'LEAVE route must point to /api/v2/organizations/{id}/leave with encoded id'
  );
});

test('4. V2 ARCHIVE endpoint builder uses /api/v2/organizations/{id}/archive (FIND-LC-04)', () => {
  assert.ok(apiConfigSource.includes('ARCHIVE:'), 'ARCHIVE route builder must exist in api.config.ts');
  assert.ok(
    apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(id)}/archive'),
    'ARCHIVE route must point to /api/v2/organizations/{id}/archive with encoded id'
  );
});

test('5. V2 REACTIVATE / RESTORE endpoint builder uses /api/v2/organizations/{id}/reactivate', () => {
  assert.ok(apiConfigSource.includes('REACTIVATE:'), 'REACTIVATE route builder must exist in api.config.ts');
  assert.ok(
    apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(id)}/reactivate'),
    'REACTIVATE route must point to /api/v2/organizations/{id}/reactivate with encoded id'
  );
});

test('6. V2 GET and UPDATE endpoint builders use /api/v2/organizations/{id}', () => {
  assert.ok(
    apiConfigSource.includes('GET:               (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}`'),
    'GET route must use /api/v2/organizations/{id}'
  );
  assert.ok(
    apiConfigSource.includes('UPDATE:            (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}`'),
    'UPDATE route must use /api/v2/organizations/{id}'
  );
});

// ─── 2. Service Layer Contracts & Payload Validation ──────────────────────────

test('7. orgService.transferOwnership sends new_owner_id and optional expected_version', () => {
  assert.ok(orgServiceSource.includes('async transferOwnership(orgId: string, newOwnerId: string, expectedVersion?: number)'), 'transferOwnership signature must accept orgId, newOwnerId, expectedVersion');
  assert.ok(orgServiceSource.includes('new_owner_id: newOwnerId'), 'transferOwnership payload must use new_owner_id');
  assert.ok(orgServiceSource.includes('API_ENDPOINTS.ORGS.TRANSFER(orgId)'), 'transferOwnership must call API_ENDPOINTS.ORGS.TRANSFER');
});

test('8. orgService.archiveOrg and reactivateOrg send authoritative V2 requests', () => {
  assert.ok(orgServiceSource.includes('async archiveOrg(id: string, expectedVersion?: number)'), 'archiveOrg method must exist');
  assert.ok(orgServiceSource.includes('API_ENDPOINTS.ORGS.ARCHIVE(id)'), 'archiveOrg must call API_ENDPOINTS.ORGS.ARCHIVE');
  assert.ok(orgServiceSource.includes('async reactivateOrg(id: string, expectedVersion?: number)'), 'reactivateOrg method must exist');
  assert.ok(orgServiceSource.includes('API_ENDPOINTS.ORGS.REACTIVATE(id)'), 'reactivateOrg must call API_ENDPOINTS.ORGS.REACTIVATE');
  assert.ok(orgServiceSource.includes('async restoreOrg(id: string, expectedVersion?: number)'), 'restoreOrg alias must exist');
});

test('9. orgService.deleteOrg and leaveOrg invoke authoritative V2 endpoints', () => {
  assert.ok(orgServiceSource.includes('async deleteOrg(id: string, expectedVersion?: number)'), 'deleteOrg method must accept optional expectedVersion');
  assert.ok(orgServiceSource.includes('API_ENDPOINTS.ORGS.DELETE(id)'), 'deleteOrg must call API_ENDPOINTS.ORGS.DELETE');
  assert.ok(orgServiceSource.includes('async leaveOrg(id: string)'), 'leaveOrg method must exist');
  assert.ok(orgServiceSource.includes('API_ENDPOINTS.ORGS.LEAVE(id)'), 'leaveOrg must call API_ENDPOINTS.ORGS.LEAVE');
});

test('10. Org interface includes V2 lifecycle fields: is_archived, archived_at, deleted_at, version', () => {
  assert.ok(orgServiceSource.includes('is_archived?: boolean'), 'Org interface must include is_archived');
  assert.ok(orgServiceSource.includes('archived_at?: string | null'), 'Org interface must include archived_at');
  assert.ok(orgServiceSource.includes('deleted_at?:  string | null'), 'Org interface must include deleted_at');
  assert.ok(orgServiceSource.includes('version?:     number'), 'Org interface must include version');
});

// ─── 3. Static Audit — Zero Active V1 Lifecycle References (FIND-LC-03) ────────

test('11. Zero active references to /api/v1/organizations/{id}/transfer-ownership', () => {
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/${id}/transfer-ownership'), 'V1 transfer route must be eliminated');
  assert.ok(!orgServiceSource.includes('/api/v1/organizations/${id}/transfer-ownership'), 'No raw V1 transfer URL in orgService');
  assert.ok(!orgDangerTabSource.includes('/api/v1/organizations'), 'No raw V1 URLs in OrgDangerTab');
});

test('12. Zero active references to /api/v1/organizations/{id}/leave', () => {
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/${id}/leave'), 'V1 leave route must be eliminated');
  assert.ok(!orgServiceSource.includes('/api/v1/organizations/${id}/leave'), 'No raw V1 leave URL in orgService');
});

test('13. Zero active references to legacy DELETE /api/v1/organizations/{id}', () => {
  assert.ok(!apiConfigSource.includes('DELETE:            (id: string) => `/api/v1/organizations/${id}`'), 'V1 delete route must be eliminated');
});

// ─── 4. UI Lifecycle State Matrix & Security Controls (FIND-LC-04) ─────────────

test('14. OrgDangerTab defines active, suspended, archived, and deleted state guards', () => {
  assert.ok(orgDangerTabSource.includes('const isDeleted = Boolean(org.deleted_at);'), 'isDeleted state check must exist');
  assert.ok(orgDangerTabSource.includes('const isArchived = Boolean(org.is_archived) && !isDeleted;'), 'isArchived state check must exist');
  assert.ok(orgDangerTabSource.includes('const isSuspended = !org.is_active && !isArchived && !isDeleted;'), 'isSuspended state check must exist');
  assert.ok(orgDangerTabSource.includes('const isActive = org.is_active && !isArchived && !isDeleted;'), 'isActive state check must exist');
});

test('15. OrgDangerTab renders state banners for archived and suspended organizations', () => {
  assert.ok(orgDangerTabSource.includes('Organization is Archived (Read-Only)'), 'Archived state banner must be present');
  assert.ok(orgDangerTabSource.includes('Organization is Suspended'), 'Suspended state banner must be present');
  assert.ok(orgDangerTabSource.includes('Workspace Deleted'), 'Deleted state banner must be present');
});

test('16. OrgDangerTab exposes ArchiveSection for active orgs to owners and admins', () => {
  assert.ok(orgDangerTabSource.includes('function ArchiveSection'), 'ArchiveSection component must exist');
  assert.ok(orgDangerTabSource.includes('{canManage && <ArchiveSection org={org} onUpdated={onOrgUpdated} />}'), 'ArchiveSection must be conditionally rendered for canManage in active state');
});

test('17. OrgDangerTab exposes ReactivateSection for archived/suspended orgs to owners and admins', () => {
  assert.ok(orgDangerTabSource.includes('function ReactivateSection'), 'ReactivateSection component must exist');
  assert.ok(orgDangerTabSource.includes('mode="restore"'), 'ReactivateSection must support restore mode for archived orgs');
  assert.ok(orgDangerTabSource.includes('mode="reactivate"'), 'ReactivateSection must support reactivate mode for suspended orgs');
});

test('18. OrgDangerTab prevents mutations on deleted organizations', () => {
  assert.ok(
    orgDangerTabSource.includes('if (isDeleted) {\n    return (\n      <div className="space-y-6">\n        <DangerHeader />\n        <DeletedBanner org={org} />\n      </div>\n    );\n  }'),
    'Deleted organizations must short-circuit to DeletedBanner with no action sections'
  );
});

test('19. OrgDangerTab requires explicit name verification input for deletion', () => {
  assert.ok(orgDangerTabSource.includes('confirmInput.trim().toLowerCase() === org.name.trim().toLowerCase()'), 'Delete requires typed org name verification');
  assert.ok(orgDangerTabSource.includes('disabled={!isMatched || deleting}'), 'Delete button must be disabled until exact name is typed');
});

test('20. OrgDangerTab uses ConfirmDialog for all destructive/lifecycle operations', () => {
  assert.ok(orgDangerTabSource.includes('Transfer Organization Ownership'), 'Transfer ConfirmDialog title');
  assert.ok(orgDangerTabSource.includes('Archive Workspace'), 'Archive ConfirmDialog label');
  assert.ok(orgDangerTabSource.includes('Delete Organization'), 'Delete ConfirmDialog label');
  assert.ok(orgDangerTabSource.includes('Confirm Leave'), 'Leave ConfirmDialog label');
});

test('21. OrgDangerTab handles duplicate submission prevention and error extraction', () => {
  assert.ok(orgDangerTabSource.includes('disabled={transferring}'), 'Transfer select disabled when transferring');
  assert.ok(orgDangerTabSource.includes('disabled={archiving}'), 'Archive button disabled when archiving');
  assert.ok(orgDangerTabSource.includes('disabled={reactivating}'), 'Reactivate button disabled when reactivating');
  assert.ok(orgDangerTabSource.includes('disabled={leaving}'), 'Leave button disabled when leaving');
  assert.ok(orgDangerTabSource.includes('ee?.response?.data?.error?.detail ?? ee?.error?.detail ?? ee?.message'), 'Errors safely extracted from V2 envelopes');
});

test('22. OrgSettingsPage mounts OrgDangerTab for all workspace roles with effective role resolution', () => {
  assert.ok(orgSettingsPageSource.includes('value="danger"'), 'Danger tab trigger accessible in navigation');
  assert.ok(orgSettingsPageSource.includes('myRole={effectiveRole}'), 'OrgDangerTab receives effectiveRole');
  assert.ok(orgSettingsPageSource.includes('onOrgUpdated={setOrg}'), 'OrgDangerTab receives setOrg callback for state updates');
});

// ─── 5. General Settings Update V2 Contract Verification (FIND-COMP-01) ──────

test('23. orgService.updateOrg uses PATCH /api/v2/organizations/{id} and does not use PUT', () => {
  assert.ok(
    orgServiceSource.includes('ptkClient.patch<Org>(API_ENDPOINTS.ORGS.UPDATE(id), payload)'),
    'orgService.updateOrg must call ptkClient.patch with API_ENDPOINTS.ORGS.UPDATE(id)'
  );
  assert.ok(
    !orgServiceSource.includes('ptkClient.put<Org>(API_ENDPOINTS.ORGS.UPDATE(id)'),
    'orgService.updateOrg must NOT call ptkClient.put'
  );
});

test('24. API_ENDPOINTS.ORGS.UPDATE points to V2 endpoint /api/v2/organizations/{id}', () => {
  assert.ok(
    apiConfigSource.includes('UPDATE:            (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}`'),
    'ORGS.UPDATE route must point to /api/v2/organizations/{id}'
  );
});

test('25. Zero active V1 organization update references remain in application code', () => {
  assert.ok(
    !apiConfigSource.includes('UPDATE:            (id: string) => `/api/v1/organizations/'),
    'No V1 organization update route in api.config.ts'
  );
  assert.ok(
    !orgServiceSource.includes('ptkClient.put<Org>(API_ENDPOINTS.ORGS.UPDATE') &&
    !orgServiceSource.includes('ptkClient.put(API_ENDPOINTS.ORGS.UPDATE') &&
    !orgServiceSource.includes('/api/v1/organizations/${id}`'),
    'No V1 or PUT organization update call in orgService'
  );
});

