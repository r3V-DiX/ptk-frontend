# BE-V2-ORGS-SETTINGS-AUDIT-REPORT.md — Organization Settings & Control Plane Parity Audit

## 1. Executive Summary

A comprehensive, read-only audit of Pentoolkit V2 Organization Settings and tenant governance was conducted across `ptk-backend` and `ptk-frontend`.

### Audit Highlights
- **V2 Endpoint Parity**: Organization creation (`POST /api/v2/organizations`), list (`GET /api/v2/organizations`), detail (`GET /api/v2/organizations/{org_id}`), metadata update (`PATCH /api/v2/organizations/{org_id}`), plan assignment (`POST /api/v2/organizations/{org_id}/plan`), entitlements/policy (`GET /api/v2/organizations/{org_id}/policy`), and suspension (`POST /api/v2/organizations/{org_id}/suspend`) exist in backend V2.
- **Frontend Stale V1 Dependencies**:
  - `OrgGeneralTab.tsx` and `orgService.updateOrg` still call `PUT /api/v1/organizations/{id}` instead of `PATCH /api/v2/organizations/{org_id}`.
  - `OrgSettingsPage.tsx` and `orgService.getOrg` still call `GET /api/v1/organizations/{id}` instead of `GET /api/v2/organizations/{org_id}`.
  - `OrgOverviewTab.tsx` still calls `GET /api/v1/organizations/{id}/stats` and `GET /api/v1/organizations/{id}/activity`.
  - `OrgDangerTab.tsx` calls `POST /api/v1/organizations/{id}/transfer-ownership`, `DELETE /api/v1/organizations/{id}`, and `DELETE /api/v1/organizations/{id}/leave`.
- **Backend V2 Lifecycle Gaps**:
  - `POST /api/v2/organizations/{org_id}/transfer-ownership` returns HTTP 501 `not_implemented`.
  - `DELETE /api/v2/organizations/{org_id}` (soft-delete / purge) is completely missing from V2 router.
  - Organization `archive`, `reactivate`, and `restore` exist on `OrganizationService` but have no exposed V2 API endpoints.
  - Organization member leave (`DELETE /api/v2/organizations/{org_id}/leave` or `/api/v2/memberships/self`) is not yet formalized in V2.
- **Security & Authorization Model**:
  - V2 uses `require_org_permission(PermissionV2.*)` based on verified session identity + path parameter + V2 `memberships`/`role_permissions` tables.
  - Client-supplied `X-Org-ID` header is ignored by V2 routers in favor of path parameters and session tokens.
- **Members & Invitations**:
  - Fully migrated and verified in `FE-V2-ORGS-MEMBERS-1` and `FE-V2-ORGS-INVITATIONS-1`.

---

## 2. Current Architecture

```
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                                FRONTEND UI SURFACES                                       │
│                                                                                           │
│  [ OrgSettingsPage ] ──────┬──► [ OrgOverviewTab ]  ──► stats & activity (V1)             │
│                            ├──► [ OrgGeneralTab ]   ──► update profile (V1 -> V2 Gap)     │
│                            ├──► [ OrgMembersTab ]   ──► V2 memberships & invitations (V2) │
│                            ├──► [ OrgBillingTab ]   ──► V2 policy & plan assign (V2)      │
│                            └──► [ OrgDangerTab ]    ──► transfer, delete, leave (V1)      │
└───────────────────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                             BACKEND ROUTING & ENFORCEMENT                                 │
│                                                                                           │
│  /api/v2/organizations/*  (V2 Router)             /api/v1/organizations/* (Legacy V1)     │
│    ├── POST   /organizations (Create)               ├── GET    /organizations             │
│    ├── GET    /organizations (List)                 ├── GET    /organizations/{id}        │
│    ├── GET    /organizations/{id} (Detail)          ├── PUT    /organizations/{id}        │
│    ├── PATCH  /organizations/{id} (Update)          ├── DELETE /organizations/{id}        │
│    ├── POST   /organizations/{id}/plan              ├── POST   /organizations/{id}/xfer   │
│    ├── GET    /organizations/{id}/policy            ├── GET    /organizations/{id}/stats  │
│    ├── POST   /organizations/{id}/suspend           └── GET    /organizations/{id}/act    │
│    └── POST   /organizations/{id}/transfer (501)                                          │
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Backend Endpoint Inventory

| Method | Endpoint | Version | Auth Guard | Permission | Tenant Source | Mutation? | Audit Log? | Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `POST` | `/api/v2/organizations` | V2 | `get_authenticated_context` | Identity Active | Session Token | Yes | `organization.created` | Active |
| `GET` | `/api/v2/organizations` | V2 | `get_authenticated_context` | Identity Active | Session Token | No | No | Active |
| `GET` | `/api/v2/organizations/{org_id}` | V2 | `require_org_permission()` | Any Active Member | Path Parameter | No | No | Active |
| `PATCH` | `/api/v2/organizations/{org_id}` | V2 | `require_org_permission(ORG_WRITE)` | `org.write` | Path Parameter | Yes | `organization.updated` | Active |
| `POST` | `/api/v2/organizations/{org_id}/plan` | V2 | `require_org_permission(ORG_WRITE)` | `org.write` | Path Parameter | Yes | DB Commit | Active |
| `GET` | `/api/v2/organizations/{org_id}/entitlements` | V2 | `require_org_permission()` | Any Active Member | Path Parameter | No | No | Active |
| `GET` | `/api/v2/organizations/{org_id}/policy` | V2 | `require_org_permission()` | Any Active Member | Path Parameter | No | No | Active |
| `POST` | `/api/v2/organizations/{org_id}/suspend` | V2 | `require_org_permission(ORG_MANAGE)` | `org.manage` | Path Parameter | Yes | `organization.suspended` | Active |
| `POST` | `/api/v2/organizations/{org_id}/transfer-ownership` | V2 | `None` | Owner Only | Path Parameter | No | No | **501 Not Implemented** |
| `GET` | `/api/v2/plans` | V2 | None (Public) | None | Public Catalog | No | No | Active |
| `GET` | `/api/v2/admin/orgs` | V2 | `require_platform_admin` | Platform Admin | Query Params | No | No | Active |
| `GET` | `/api/v2/admin/orgs/{id}` | V2 | `require_platform_admin` | Platform Admin | Path Parameter | No | No | Active |
| `PATCH`| `/api/v2/admin/orgs/{id}/status` | V2 | `require_platform_admin` | Platform Admin | Path Parameter | Yes | `PLATFORM_ADMIN_ORG_*` | Active |
| `PATCH`| `/api/v2/admin/orgs/{id}/plan` | V2 | `require_platform_admin` | Platform Admin | Path Parameter | Yes | `PLATFORM_ADMIN_ORG_PLAN_*` | Active |
| `GET` | `/api/v1/organizations` | V1 | `get_current_user` | User Session | Legacy Session | No | No | Legacy |
| `GET` | `/api/v1/organizations/{org_id}` | V1 | `get_current_user` | Member Check | Path Parameter | No | No | Legacy (Active in FE) |
| `PUT` | `/api/v1/organizations/{org_id}` | V1 | `get_current_user` | Admin/Owner | Path Parameter | Yes | `org_updated` | Legacy (Active in FE) |
| `DELETE`| `/api/v1/organizations/{org_id}` | V1 | `get_current_user` | Owner Only | Path Parameter | Yes | `org_deleted` | Legacy (Active in FE) |
| `POST` | `/api/v1/organizations/{org_id}/transfer-ownership` | V1 | `get_current_user` | Owner Only | Path Parameter | Yes | `org_ownership_transferred` | Legacy (Active in FE) |
| `DELETE`| `/api/v1/organizations/{org_id}/leave` | V1 | `get_current_user` | Member Check | Path Parameter | Yes | `org_member_left` | Legacy (Active in FE) |
| `GET` | `/api/v1/organizations/{org_id}/stats` | V1 | `get_current_user` | Member Check | Path Parameter | No | No | Legacy (Active in FE) |
| `GET` | `/api/v1/organizations/{org_id}/activity` | V1 | `get_current_user` | Member Check | Path Parameter | No | No | Legacy (Active in FE) |

---

## 4. Frontend API Inventory

| Constant / Method | Frontend Path / File | Target Endpoint | Active Consumer Component |
| :--- | :--- | :--- | :--- |
| `AUTH_V2.ORGANIZATIONS` | `src/config/api.config.ts` | `GET /api/v2/organizations` | `OrgSwitcher.tsx`, `useOrgs.ts` |
| `AUTH_V2.ORGANIZATIONS` | `src/config/api.config.ts` | `POST /api/v2/organizations` | `CreateOrgModal.tsx` |
| `AUTH_V2.CONTEXT.ORGANIZATION` | `src/config/api.config.ts` | `POST /api/v2/auth/context/organization` | `useOrgs.ts` (switchOrg) |
| `ORGS.GET` | `src/config/api.config.ts` | `GET /api/v1/organizations/${id}` | `OrgSettingsPage.tsx`, `orgService.getOrg` |
| `ORGS.UPDATE` | `src/config/api.config.ts` | `PUT /api/v1/organizations/${id}` | `OrgGeneralTab.tsx`, `orgService.updateOrg` |
| `ORGS.DELETE` | `src/config/api.config.ts` | `DELETE /api/v1/organizations/${id}` | `OrgDangerTab.tsx`, `orgService.deleteOrg` |
| `ORGS.TRANSFER` | `src/config/api.config.ts` | `POST /api/v1/organizations/${id}/transfer-ownership` | `OrgDangerTab.tsx`, `orgService.transferOwnership` |
| `ORGS.LEAVE` | `src/config/api.config.ts` | `DELETE /api/v1/organizations/${id}/leave` | `OrgDangerTab.tsx`, `orgService.leaveOrg` |
| `ORGS.STATS` | `src/config/api.config.ts` | `GET /api/v1/organizations/${id}/stats` | `OrgOverviewTab.tsx`, `OrgQuickActions.tsx`, `orgService.getStats` |
| `ORGS.ACTIVITY` | `src/config/api.config.ts` | `GET /api/v1/organizations/${id}/activity` | `OrgOverviewTab.tsx`, `OrgOverviewActivity.tsx`, `orgService.getActivity` |
| *Direct call* | `OrgBillingTab.tsx` | `POST /api/v2/organizations/${org.id}/plan` | `OrgBillingTab.tsx` (handlePlanChange) |
| *Direct call* | `useOrganizationPolicy.ts` | `GET /api/v2/organizations/${orgId}/policy` | `OrgBillingTab.tsx`, `OrgOverviewTab.tsx`, `OrgHeader.tsx` |

---

## 5. UI ↔ Backend Parity Matrix

| UI Capability | UI Location | Frontend API | Backend API | V2? | Server Enforced? | Client Trusted? | Working? | Status / Gap |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Fetch Org Detail** | `OrgSettingsPage.tsx` | `orgService.getOrg` | `GET /api/v1/organizations/{id}` | **No** | Yes (V1) | No | Yes | **Gap**: V2 `GET /api/v2/organizations/{org_id}` exists; FE calls V1. |
| **Update Org Profile** | `OrgGeneralTab.tsx` | `orgService.updateOrg` | `PUT /api/v1/organizations/{id}` | **No** | Yes (V1) | No | Yes | **Gap**: V2 `PATCH /api/v2/organizations/{org_id}` exists; FE calls V1 PUT. |
| **View Entitlements/Policy**| `OrgBillingTab.tsx` | `useOrganizationPolicy` | `GET /api/v2/organizations/{id}/policy` | **Yes** | Yes (V2) | No | Yes | Fully functional V2. |
| **Change Billing Plan** | `OrgBillingTab.tsx` | `ptkClient.post` | `POST /api/v2/organizations/{id}/plan` | **Yes** | Yes (V2) | No | Yes | Fully functional V2. |
| **Manage Members** | `OrgMembersTab.tsx` | `useOrgMembers` | `GET /api/v2/memberships` | **Yes** | Yes (V2) | No | Yes | Fully functional V2. |
| **Invite Team Member** | `OrgMembersTab.tsx` | `useInviteMember` | `POST /api/v2/organizations/{id}/invitations` | **Yes** | Yes (V2) | No | Yes | Fully functional V2. |
| **Transfer Ownership** | `OrgDangerTab.tsx` | `orgService.transferOwnership` | `POST /api/v1/organizations/{id}/transfer-ownership` | **No** | Yes (V1) | No | Yes | **Gap**: V2 endpoint returns 501. FE hits V1. |
| **Delete Organization**| `OrgDangerTab.tsx` | `orgService.deleteOrg` | `DELETE /api/v1/organizations/{id}` | **No** | Yes (V1) | No | Yes | **Gap**: V2 delete endpoint does not exist. FE hits V1. |
| **Leave Organization** | `OrgDangerTab.tsx` | `orgService.leaveOrg` | `DELETE /api/v1/organizations/{id}/leave` | **No** | Yes (V1) | No | Yes | **Gap**: V2 leave endpoint does not exist. FE hits V1. |
| **Overview Resource Stats**| `OrgOverviewTab.tsx` | `orgService.getStats` | `GET /api/v1/organizations/{id}/stats` | **No** | Yes (V1) | No | Yes | **Gap**: V2 stats endpoint does not exist. FE hits V1. |
| **Overview Activity Feed** | `OrgOverviewTab.tsx` | `orgService.getActivity` | `GET /api/v1/organizations/{id}/activity` | **No** | Yes (V1) | No | Yes | **Gap**: V2 activity endpoint does not exist. FE hits V1. |

---

## 6. V1 → V2 Migration Matrix

| Legacy V1 Route | V2 Equivalent Route | Migration Status | Action Required |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/organizations` | `GET /api/v2/organizations` | Backend V2 Exists | Migrate any remaining caller to V2. |
| `POST /api/v1/organizations` | `POST /api/v2/organizations` | Backend V2 Exists | Migrate any remaining caller to V2. |
| `GET /api/v1/organizations/{id}` | `GET /api/v2/organizations/{org_id}` | Backend V2 Exists | Update `orgService.getOrg` and `api.config.ts`. |
| `PUT /api/v1/organizations/{id}` | `PATCH /api/v2/organizations/{org_id}` | Backend V2 Exists | Update `orgService.updateOrg` to call PATCH V2. |
| `POST /api/v1/organizations/{id}/transfer-ownership` | `POST /api/v2/organizations/{org_id}/transfer-ownership` | **Backend Gap (501)** | Implement V2 transfer-ownership backend & wire frontend. |
| `DELETE /api/v1/organizations/{id}` | *None* (`DELETE /api/v2/organizations/{org_id}`) | **Backend Gap (Missing)** | Implement V2 organization delete / soft-delete endpoint. |
| `DELETE /api/v1/organizations/{id}/leave` | *None* (`DELETE /api/v2/organizations/{org_id}/members/self` or `/leave`) | **Backend Gap (Missing)** | Implement V2 member self-leave endpoint. |
| `GET /api/v1/organizations/{id}/stats` | *None* (`GET /api/v2/organizations/{org_id}/stats`) | **Backend Gap (Missing)** | Implement V2 organization stats endpoint. |
| `GET /api/v1/organizations/{id}/activity` | *None* (`GET /api/v2/organizations/{org_id}/activity`) | **Backend Gap (Missing)** | Implement V2 tenant activity stream endpoint. |

---

## 7. Organization Authorization Model

### 7.1 Server-Side Invariants
1. **Authentication Token Resolution**:
   - `get_authenticated_context` parses the bearer token from `Authorization: Bearer <token>`, validates the session in `SessionService`, and loads the `Identity` record.
2. **Permission Check**:
   - `require_org_permission(permission: Optional[str])` takes `org_id` from the URL path.
   - Calls `OrganizationAuthorizationService.require_access(identity_id, org_id, permission)`.
   - Resolves active membership in the target organization (`status == ACTIVE`).
   - Checks `RolePermission` joined with `PermissionModel` where `code == permission`.
   - `role_owner` possesses a blanket override granting all permissions.
3. **Tenant Context Immutability**:
   - The client cannot spoof membership or elevate role by passing JSON properties (`role`, `owner_id`, `is_admin`, etc.). Unknown fields are rejected with HTTP 422 (`ConfigDict(extra="forbid")`).

---

## 8. Tenant Isolation Analysis

1. **URL Path Parameter Binding**:
   - Every tenant-scoped V2 endpoint derives `org_id` strictly from the URL path parameter (`/api/v2/organizations/{org_id}/...`).
2. **Strict Session Verification**:
   - The user's active membership is validated in database tables before executing the service call.
   - If User A attempts to access `/api/v2/organizations/org_B/policy`, backend returns HTTP 403 `FORBIDDEN`.
3. **Client-Side Cache Separation**:
   - Frontend TanStack Query keys are strictly tenant-scoped (e.g. `['organization-policy', orgId]`, `['organization-members', orgId]`, `['organization-invitations', orgId]`).
   - Queries are automatically disabled when `orgId` is missing (`enabled: Boolean(orgId)`).

---

## 9. Plan / Entitlement Analysis

1. **Server Authoritative Policy Engine**:
   - `policy_resolver.py` computes the effective organization policy based on `Plan`, `PlanTier`, and tenant overrides.
   - Feature flags, scanner engine access (e.g. Nuclei, ZAP, SQLMap, SSLyze), monthly scan quotas, and seat limits are calculated dynamically on the server.
2. **Frontend Entitlements Presentation**:
   - `OrgBillingTab.tsx` consumes the server policy directly without overriding server decisions.
   - `PLAN_COMPARISON` in `OrgBillingTab.tsx` contains static marketing copy and pricing labels for display purposes only. Plan assignment via `POST /api/v2/organizations/{org_id}/plan` is verified server-side against database `Plan` records.

---

## 10. Lifecycle Analysis

1. **Organization Creation**:
   - `POST /api/v2/organizations` creates organization, initial workspace, and `role_owner` membership atomically via `TransactionScope` and `create_organization_for_owner`.
   - Supports idempotency keys (`Idempotency-Key` header).
2. **Organization Suspension**:
   - `POST /api/v2/organizations/{org_id}/suspend` transitions active tenant to `is_active = False`.
   - Platform admin can suspend/reactivate via `PATCH /api/v2/admin/orgs/{org_id}/status`.
3. **Lifecycle Gaps**:
   - **Reactivation**: `reactivate_organization` exists in `OrganizationService` but is not exposed to tenant owners on V2 API.
   - **Archival**: `archive_organization` exists in `OrganizationService` but is not exposed on V2 API.
   - **Deletion**: Soft-delete/purge is missing from V2 router.
   - **Ownership Transfer**: V2 router endpoint returns 501.

---

## 11. Workspace Relationship Analysis

1. **Data Model Relationship**:
   - Organization is a multi-tenant container.
   - Workspace is an asset execution and scanning boundary (`workspaces` table).
   - An organization owns 1 or more workspaces (`owner_kind == 'organization'`, `org_id == org.id`).
   - Personal users have identity-owned workspaces (`owner_kind == 'identity'`, `identity_id == identity.id`).
2. **Context Resolution**:
   - `POST /api/v2/auth/context/organization` switches active organization context.
   - `POST /api/v2/auth/context/workspace` switches active workspace context within an organization.
3. **Frontend UI Assumption**:
   - Frontend UI frequently uses the terms "Organization" and "Workspace" interchangeably in settings headers (e.g., "Workspace Settings", "Personal Workspace").

---

## 12. Hardcoded Values Audit

| File | Hardcoded Element | Classification | Risk |
| :--- | :--- | :--- | :---: |
| `OrgBillingTab.tsx` | `PLAN_COMPARISON` array (feature descriptions, tier labels, prices) | Presentation-only constant | Low (Safe presentation) |
| `OrgBillingTab.tsx` | `TIER_COLORS` mapping | Presentation-only constant | None (Styling) |
| `OrgMembersTab.tsx` | Role options (`admin`, `analyst`, `viewer`) | Presentation-only constant | Low (Mapped to V2 role IDs) |
| `OrgBadges.tsx` | `ROLE_LABELS` and role pill colors | Presentation-only constant | None (Styling) |
| `OrgDangerTab.tsx` | Role comparison `myRole === 'owner'` | Backend-authoritative but duplicated | Medium (Gated client-side; server must enforce) |

---

## 13. Client-Trust Audit

| Field / Context | Client Influence Potential | Server Validation | Severity |
| :--- | :--- | :--- | :---: |
| `org_id` | Passed in URL path or `X-Org-ID` header | Verified against session identity membership in V2 DB | **Safe** |
| `workspace_id` | Passed in request body or URL path | Verified against organization ownership in V2 DB | **Safe** |
| `identity_id` / `user_id` | Passed in request body | Ignored; extracted strictly from authenticated session token | **Safe** |
| `role_id` / `role` | Client selects role in invite / member form | Server rejects `role_owner` and enforces RBAC catalog | **Safe** |
| `plan_id` | Client selects plan in billing tab | Server validates against `Plan` table and enforces quotas | **Safe** |
| `is_platform_admin` | Client claims admin in UI | Strictly derived from `identity.role == 'ADMIN'` in JWT/DB | **Safe** |

---

## 14. Security Test Coverage

### Existing Backend Coverage
- **Cross-Tenant Security**: Tested in `test_fi_a52c_cross_org_security.py` and `test_membership_org_isolation.py`.
- **RBAC Authorization**: Tested in `test_organization_api_organizations.py` and `test_organization_api_memberships.py`.
- **Invitations V2**: Tested in `test_v2_organization_invitations.py` (21/21 passing).
- **Idempotency**: Tested in `test_be_onb_v2_4_organization_idempotency.py`.

### Identified Test Gap
- `test_organization_api_organizations.py` has test mock mismatch where `_FakeOrgAuthorizationService` in unit tests needs update for the `identity` keyword parameter.

---

## 15. Findings Classification (P0 – P3)

### P1 — Important V2 Parity & Lifecycle Gaps
- **FINDING-V2-ORGS-01**: `POST /api/v2/organizations/{org_id}/transfer-ownership` returns HTTP 501 `not_implemented`. Frontend is forced to rely on legacy V1 route.
- **FINDING-V2-ORGS-02**: V2 organization deletion (`DELETE /api/v2/organizations/{org_id}`) and member leave (`DELETE /api/v2/organizations/{org_id}/leave`) are missing from V2 router.
- **FINDING-V2-ORGS-03**: Frontend profile updates (`OrgGeneralTab.tsx`) and organization reads (`OrgSettingsPage.tsx`) use legacy `PUT /api/v1/organizations/{id}` and `GET /api/v1/organizations/{id}` instead of V2 endpoints.
- **FINDING-V2-ORGS-04**: Tenant overview statistics (`/stats`) and activity stream (`/activity`) lack authoritative V2 endpoints.

### P2 — Operational & Schema Consistency
- **FINDING-V2-ORGS-05**: Organization `archive`, `reactivate`, and `restore` state transitions exist in `OrganizationService` domain layer but lack HTTP route exposure in V2.
- **FINDING-V2-ORGS-06**: `test_organization_api_organizations.py` mock class `_FakeOrgAuthorizationService` needs keyword argument alignment with `authorization.py`.

### P3 — Technical Debt & Cleanup
- **FINDING-V2-ORGS-07**: `src/config/api.config.ts` still contains legacy `ORGS` block referencing V1 routes that should be transitioned to `ORGS_V2`.

---

## 16. Recommended Remediation Roadmap

1. **Task 1: `BE-V2-ORGS-LIFECYCLE-1`** (Backend Lifecycle & Danger Zone)
   - Implement `POST /api/v2/organizations/{org_id}/transfer-ownership`.
   - Implement `DELETE /api/v2/organizations/{org_id}` (soft-delete / purge).
   - Implement `DELETE /api/v2/organizations/{org_id}/leave` (member self-leave).
   - Expose `POST /api/v2/organizations/{org_id}/archive` and `POST /api/v2/organizations/{org_id}/reactivate`.

2. **Task 2: `BE-V2-ORGS-OVERVIEW-1`** (Backend Stats & Activity Parity)
   - Implement `GET /api/v2/organizations/{org_id}/stats`.
   - Implement `GET /api/v2/organizations/{org_id}/activity`.

3. **Task 3: `FE-V2-ORGS-SETTINGS-PARITY-1`** (Frontend Settings Migration)
   - Add `ORGS_V2` configuration in `src/config/api.config.ts`.
   - Migrate `getOrg`, `updateOrg`, `deleteOrg`, `transferOwnership`, `leaveOrg`, `getStats`, and `getActivity` in `org.service.ts` to V2.
   - Update `OrgGeneralTab.tsx`, `OrgDangerTab.tsx`, and `OrgOverviewTab.tsx` to consume V2.
   - Remove legacy `ORGS` V1 endpoints from application code.

---

## 17. Overall Readiness Verdict

**`PASS WITH TARGETED REMEDIATIONS`**
