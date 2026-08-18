# FE-V2-ORGS-MEMBERS-1: Organization Membership V2 Migration & Capability Verification Report

**Sprint / Task**: FE-V2-ORGS-MEMBERS-1  
**Repository**: `ptk-frontend` (paired with `ptk-backend`)  
**Date**: 2026-08-18  
**Final Verdict**: **`PASS WITH FINDINGS`**

---

## 1. Executive Summary

The Organization Members experience in Pentoolkit (`ptk-frontend`) has been successfully migrated from legacy V1 endpoints (`/api/v1/organizations/{org_id}/members...`) to authoritative V2 Membership APIs (`/api/v2/memberships...`).

All member listings, role modifications, and membership revocations now communicate directly with the server-authoritative V2 endpoints, enforcing tenant-isolated TanStack Query caching keyed by `orgId`. 

During capability verification, backend inspection confirmed that V2 invitation endpoints currently exist only as 501 stubs in `ptk-backend/app/api/v2/organizations/memberships_invitations.py`. In accordance with project governance, existing V1 invitation capabilities were preserved to prevent functional regressions and are clearly documented as a deferred backend gap.

---

## 2. Backend V2 Contract Verification

The backend V2 membership and organization contracts were verified through static code inspection and automated pytest execution (`48 passed in test_organization_api_memberships.py`):

| Endpoint | Method | Role / Permission | Contract / Schema |
| :--- | :--- | :--- | :--- |
| `/api/v2/memberships` | `GET` | `require_access(MEMBER_READ)` | `scope=org&scope_id={org_id}&status=&limit=&offset=` $\to$ `MembershipListResponse` |
| `/api/v2/memberships/{membership_id}` | `GET` | `require_membership_access(MEMBER_READ)` | Path: `membership_id` $\to$ `MembershipResponse` |
| `/api/v2/memberships?scope_id={org_id}` | `POST` | `require_access(MEMBER_MANAGE)` | `CreateMembershipRequest` (`identity_id`, `role_id`, `workspace_id?`) $\to$ `MembershipResponse` |
| `/api/v2/memberships/{membership_id}` | `PATCH` | `require_membership_access(MEMBER_MANAGE)` | `UpdateMembershipRequest` (`role_id`) $\to$ `MembershipResponse` |
| `/api/v2/memberships/{membership_id}` | `DELETE` | `require_membership_access(MEMBER_MANAGE)` | Path: `membership_id` $\to$ `MembershipResponse` |

---

## 3. Invitation V2 Availability Result & Backend Gap

Comprehensive backend inspection of `ptk-backend/app/api/v2/` revealed:
- `ptk-backend/app/api/v2/organizations/memberships_invitations.py` mounts 4 routes:
  - `POST /api/v2/memberships/invitations` (501 Scaffold)
  - `POST /api/v2/memberships/invitations/{invitation_id}/accept` (501 Scaffold)
  - `POST /api/v2/memberships/join-requests` (501 Scaffold)
  - `POST /api/v2/memberships/join-requests/{request_id}/approve` (501 Scaffold)
- **Status**: No live V2 invitation endpoints exist in the backend yet.
- **Action Taken**: Existing V1 invitation flows (`/api/v1/organizations/{org_id}/invite`, `/api/v1/organizations/{org_id}/invitations`, and `/api/v1/organizations/{org_id}/invitations/{inv_id}/resend`) were left functional without guessing or fabricating endpoints.

---

## 4. V1 $\to$ V2 Membership Mapping & Normalization

| Concept | V1 Legacy Representation | V2 Authoritative Representation | Frontend Normalized `OrgMember` |
| :--- | :--- | :--- | :--- |
| **Membership Identifier** | `user_id` (`users.id`) | `id` (`memberships.id` e.g. `memb_...`) | `membership_id: string`, `membershipId: string` |
| **User Identity** | `user_id` | `identity_id` (`identities.id`) | `user_id: string` (`identity_id`) |
| **Role Code** | `role: 'owner' \| 'admin' \| 'analyst' \| 'viewer'` | `role_id: 'role_owner' \| 'role_admin' \| 'role_member' \| 'role_viewer'` | `role: 'owner' \| 'admin' \| 'analyst' \| 'viewer'`, `role_id: string` |
| **Status** | `is_active: boolean` | `status: MembershipStatus.ACTIVE` | `is_active: boolean` |
| **Timestamps** | `joined_at` | `joined_at` / `created_at` (ISO-8601) | `joined_at: string` |

---

## 5. Files Changed

1. `src/config/api.config.ts`:
   - Added `MEMBERSHIPS_V2` namespace (`LIST`, `GET`, `CREATE`, `UPDATE_ROLE`, `DELETE`).
2. `src/features/orgs/services/org.service.ts`:
   - Enhanced `OrgMember` interface to carry `membership_id` and `role_id`.
   - Added deterministic role mappers `mapV2RoleIdToRole` and `mapRoleToV2RoleId`.
   - Refactored `listMembers` to query `API_ENDPOINTS.MEMBERSHIPS_V2.LIST`.
   - Refactored `updateMemberRole` to query `API_ENDPOINTS.MEMBERSHIPS_V2.UPDATE_ROLE(membershipId)`.
   - Refactored `removeMember` to query `API_ENDPOINTS.MEMBERSHIPS_V2.DELETE(membershipId)`.
   - Added `createMembership(orgId, identityId, roleId?, workspaceId?)`.
3. `src/features/orgs/hooks/use-org-members.ts` *(NEW)*:
   - Added `useOrgMembers`, `useOrgInvitations`, `useUpdateMemberRole`, `useRemoveMember`, `useInviteMember`, `useRevokeInvitation`, and `useResendInvitation`.
   - Enforced tenant-isolated query keys `['organization-members', orgId]` and `['organization-invitations', orgId]`.
4. `src/features/orgs/components/OrgMembersTab.tsx`:
   - Integrated `useOrgMembers` and `useOrgInvitations` hooks.
   - Refactored role updates and member removals to operate strictly on `membershipId`.
   - Preserved confirmation dialogs, empty states, and loading states.
5. `src/components/findings/FindingAssigneeControl.tsx`:
   - Verified seamless compatibility with the updated V2 `OrgMember` interface.
6. `src/tests/org-members-v2.test.mjs` *(NEW)*:
   - Created 24-test automated verification suite.

---

## 6. Tenant & Cache Isolation

- **Query Keys**: `['organization-members', orgId]` and `['organization-invitations', orgId]`.
- **Query Gate**: `enabled: Boolean(orgId)`. When `orgId` is null or undefined (e.g. Personal Workspace), the query does not execute.
- **Cross-Tenant Switching**: When switching between `Org A` and `Org B`, cache isolation prevents data leakage across tenant boundaries.

---

## 7. Verification & Test Execution Results

### A. Dedicated V2 Membership Test Suite (`node --test src/tests/org-members-v2.test.mjs`)
```
✔ 1. V2 membership list URL builder matches authoritative contract (2.044096ms)
✔ 2. V2 membership GET URL builder uses /api/v2/memberships/{id} (0.224292ms)
✔ 3. V2 membership update URL builder uses /api/v2/memberships/{id} (0.14368ms)
✔ 4. V2 membership delete URL builder uses /api/v2/memberships/{id} (0.164369ms)
✔ 5. V2 membership create URL builder uses /api/v2/memberships?scope_id={orgId} (0.149681ms)
✔ 6. No active V1 member-list calls in primary member components (0.157947ms)
✔ 7. No active V1 member-update calls in primary member components (0.227318ms)
✔ 8. No active V1 member-delete calls in primary member components (0.149371ms)
✔ 9. Invitation V1 calls are explicitly retained and deferred due to backend gap (0.378452ms)
✔ 10. Query key strictly contains orgId for membership caching (0.469243ms)
✔ 11. Missing orgId disables member query (cross-tenant safety) (0.207971ms)
✔ 12. Organization switching uses isolated cache namespaces (1.331976ms)
✔ 13. membership_id is preserved in OrgMember model and service mapping (0.124554ms)
✔ 14. Role ID mapping is deterministic across V2 roles (0.139482ms)
✔ 15. UI uses membership_id for role updates and removal mutations (0.119114ms)
✔ 16. Role update mutation invalidates member query on success (0.109617ms)
✔ 17. Remove member mutation invalidates member query on success (0.102252ms)
✔ 18. Failed mutations do not fabricate state and surface errors safely (0.109937ms)
✔ 19. 403 / permission-denied is handled safely with retry state (0.113143ms)
✔ 20. Destructive member removal requires confirmation modal (0.123883ms)
✔ 21. Empty member state renders appropriate fallback UI (0.126017ms)
✔ 22. Loading state renders animated skeleton/spinner (0.121759ms)
✔ 23. FindingAssigneeControl consumes V2 member model seamlessly (0.105408ms)
✔ 24. FindingAssigneeControl has no legacy V1 member schema dependencies (0.108574ms)
ℹ tests 24 | pass 24 | fail 0
```

### B. Global Frontend Test Suites (`node --test src/tests/*.test.mjs`)
- **Total Tests**: 126
- **Passed**: 126
- **Failed**: 0

### C. TypeScript Typecheck (`npm run type-check`)
- **Result**: `tsc --noEmit` completed with **0 errors**.

---

## 8. Static Audit Categorization

### Migrated V1 Member Calls
- `GET /api/v1/organizations/{id}/members` $\to$ `GET /api/v2/memberships?scope=org&scope_id={id}`
- `PUT /api/v1/organizations/{id}/members/{user_id}/role` $\to$ `PATCH /api/v2/memberships/{membership_id}`
- `DELETE /api/v1/organizations/{id}/members/{user_id}` $\to$ `DELETE /api/v2/memberships/{membership_id}`

### Deferred V1 Calls (Backend Gap)
- `POST /api/v1/organizations/{id}/invite`
- `GET /api/v1/organizations/{id}/invitations`
- `DELETE /api/v1/organizations/{id}/invitations/{inv_id}`
- `POST /api/v1/organizations/{id}/invitations/{inv_id}/resend`
- `GET /api/v1/organizations/invitations/preview?token=...`
- `POST /api/v1/organizations/invitations/accept`

---

## 9. Recommended Backend Follow-Up Task

- Implement BE story for V2 Invitations & Join Requests (`BE-V2-INVITATIONS-1`):
  - Replace 501 stubs in `ptk-backend/app/api/v2/organizations/memberships_invitations.py` with live implementations of `POST /api/v2/memberships/invitations`, `GET /api/v2/memberships/invitations`, and `DELETE /api/v2/memberships/invitations/{id}`.

---

## 10. Final Verdict

> **PASS WITH FINDINGS**  
> *Membership management is fully migrated to V2. Invitation functionality remains on V1 pending BE-V2 invitation API implementation.*
