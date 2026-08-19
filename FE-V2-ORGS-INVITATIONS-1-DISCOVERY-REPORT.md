# FE-V2-ORGS-INVITATIONS-1 — Discovery Report: V2 Organization Invitations Frontend Migration

## 1. Executive Summary

A comprehensive read-only audit of the Pentoolkit frontend codebase (`/home/akshay/Documents/ptk-v2-prod/ptk-frontend`) was conducted to evaluate all existing organization invitation infrastructure, endpoints, UI components, hooks, caching mechanisms, and security patterns.

### Key Audit Highlights
- **Total Active V1 Invitation Endpoint References**: **6**
- **Core UI Surfaces**:
  1. **Organization Members & Invitations Management**: [`src/features/orgs/components/OrgMembersTab.tsx`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/components/OrgMembersTab.tsx) (Admin invite bar, pending invitations list, resend, revoke).
  2. **Public Invitee Landing Page**: [`src/app/join/page.tsx`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/app/join/page.tsx) (Public unauthenticated preview, authenticated acceptance, email mismatch detection, expired/invalid token handling, post-auth redirect resumption).
- **Service Layer**: [`src/features/orgs/services/org.service.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/services/org.service.ts)
- **Hooks & Cache**: [`src/features/orgs/hooks/use-org-members.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/hooks/use-org-members.ts) using TanStack query key `['organization-invitations', orgId]`.
- **Backend Readiness**: Authoritative V2 invitation backend (`BE-V2-ORGS-INVITATIONS-1`) is 100% implemented, tested (35/35 passing tests), and committed.
- **Migration Feasibility**: High. The UI architecture already aligns cleanly with the V2 lifecycle; migrating requires zero UI restructuring and will solely update API endpoint constants, payload role mapping, response unwrapping (`target_email` vs `email`), and adding support for the new `decline` flow.

---

## 2. Current Invitation Architecture

The frontend invitation architecture consists of two primary operational flows:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│ 1. Admin Invitation Management Flow (Org Settings -> Members Tab)                           │
│                                                                                             │
│  [ OrgMembersTab.tsx ]                                                                     │
│         │                                                                                   │
│         ├─► useOrgInvitations(orgId) ────► orgService.listInvitations(orgId)               │
│         ├─► useInviteMember(orgId) ──────► orgService.inviteMember(orgId, payload)         │
│         ├─► useResendInvitation(orgId) ──► orgService.resendInvitation(orgId, inviteId)     │
│         └─► useRevokeInvitation(orgId) ──► orgService.revokeInvitation(orgId, inviteId)     │
└─────────────────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│ 2. Invitee Public & Acceptance Flow (/join?token=...)                                       │
│                                                                                             │
│  [ /join/page.tsx ]                                                                        │
│         │                                                                                   │
│         ├─► Step 1: Public Preview ──────► orgService.previewInvitation(rawToken)          │
│         │     (Unauthenticated GET /api/v2/invitations/preview?token=...)                   │
│         │                                                                                   │
│         ├─► Step 2: Auth Check                                                              │
│         │     ├── If not logged in ──────► Prompt "Sign in" or "Create account"             │
│         │     │                              (redirect preserved: /join?token=...)          │
│         │     ├── If email mismatch ─────► Show "Account Mismatch" screen                   │
│         │     │                              (offer "Sign in as {invited_email}")           │
│         │     └── If email matches ──────► Show "Accept invitation" confirm screen          │
│         │                                                                                   │
│         └─► Step 3: Authenticated Accept ─► orgService.acceptInvitation(rawToken)           │
│               (Authenticated POST /api/v2/invitations/accept)                               │
│               └─► On Success ────────────► Set active org & route to /dashboard             │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Complete V1 Endpoint Usage Audit

We identified exactly **6** active V1 invitation endpoint definitions and invocations:

| # | Constant Name | Current V1 URL in `src/config/api.config.ts` | Method in `src/features/orgs/services/org.service.ts` | Usage Location |
| :- | :--- | :--- | :--- | :--- |
| 1 | `ORGS.INVITE` | `POST /api/v1/organizations/${id}/invite` | `orgService.inviteMember` | `useInviteMember` / `OrgMembersTab.tsx` |
| 2 | `ORGS.INVITATIONS` | `GET /api/v1/organizations/${id}/invitations` | `orgService.listInvitations` | `useOrgInvitations` / `OrgMembersTab.tsx` |
| 3 | `ORGS.REVOKE_INVITATION` | `DELETE /api/v1/organizations/${id}/invitations/${invId}` | `orgService.revokeInvitation` | `useRevokeInvitation` / `OrgMembersTab.tsx` |
| 4 | `ORGS.RESEND_INVITATION` | `POST /api/v1/organizations/${id}/invitations/${invId}/resend` | `orgService.resendInvitation` | `useResendInvitation` / `OrgMembersTab.tsx` |
| 5 | `ORGS.PREVIEW_INVITATION` | `GET /api/v1/organizations/invitations/preview?token=${token}` | `orgService.previewInvitation` | `src/app/join/page.tsx` |
| 6 | `ORGS.ACCEPT_INVITATION` | `POST /api/v1/organizations/invitations/accept` | `orgService.acceptInvitation` | `src/app/join/page.tsx` |

---

## 4. Frontend Files Involved

| File | Component / Module | Responsibility |
| :--- | :--- | :--- |
| [`src/config/api.config.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/config/api.config.ts) | API Endpoints Configuration | Declares API URLs. Needs new V2 invitation endpoints. |
| [`src/features/orgs/services/org.service.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/services/org.service.ts) | `orgService` | Implements API calls, role conversions, response data unboxing. |
| [`src/features/orgs/hooks/use-org-members.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/hooks/use-org-members.ts) | React Query Hooks | Defines `useOrgInvitations`, `useInviteMember`, `useRevokeInvitation`, `useResendInvitation`, and cache keys. |
| [`src/features/orgs/components/OrgMembersTab.tsx`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/components/OrgMembersTab.tsx) | `OrgMembersTab`, `InviteBar`, `InviteRow` | Admin UI for sending invitations, rendering pending invitation table, triggering resend/revoke. |
| [`src/app/join/page.tsx`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/app/join/page.tsx) | `JoinPage`, `JoinPageInner` | Public invite landing page with token preview, auth status checks, email mismatch validation, and acceptance. |
| [`src/lib/auth/postAuthDestination.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/lib/auth/postAuthDestination.ts) | Post-Auth Router | Preserves `/join?token=...` redirect after user signs in or registers. |
| [`src/middleware.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/middleware.ts) | Next.js Edge Middleware | Allows unauthenticated public access to `/join`. |
| [`src/features/notifications/components/NotificationItem.tsx`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/notifications/components/NotificationItem.tsx) | Notifications | Renders notification items with links to `/join?token=...` or `/dashboard/org-settings`. |
| [`src/tests/org-members-v2.test.mjs`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/tests/org-members-v2.test.mjs) | Integration Test Suite | Validates frontend contracts against V2 APIs. |

---

## 5. Current Request / Response Contracts

### 5.1 Create Invitation
- **Current V1 Call**:
  ```ts
  // org.service.ts
  POST /api/v1/organizations/${orgId}/invite
  Body: { email: string, role: 'admin' | 'analyst' | 'viewer' }
  ```
- **Authoritative V2 Backend Contract**:
  ```ts
  POST /api/v2/organizations/{org_id}/invitations
  Headers: { Authorization: "Bearer <token>" }
  Body: {
    email: string;
    role: "role_admin" | "role_member" | "role_viewer"; // or legacy "admin" | "analyst" | "viewer" (normalized server-side)
  }
  Response Envelope:
  {
    "success": true,
    "data": {
      "id": "invit_xxx",
      "org_id": "org_xxx",
      "target_email": "user@example.com",
      "role": "role_member",
      "status": "SENT",
      "expires_at": "2026-08-25T12:00:00Z",
      "created_at": "2026-08-18T12:00:00Z"
    },
    "message": "Invitation sent to user@example.com"
  }
  ```

### 5.2 List Invitations
- **Current V1 Call**:
  ```ts
  // org.service.ts
  GET /api/v1/organizations/${orgId}/invitations
  ```
- **Authoritative V2 Backend Contract**:
  ```ts
  GET /api/v2/organizations/{org_id}/invitations?limit=50&offset=0&status=...
  Headers: { Authorization: "Bearer <token>" }
  Response Envelope:
  {
    "success": true,
    "data": [
      {
        "id": "invit_xxx",
        "org_id": "org_xxx",
        "target_email": "user@example.com",
        "role": "role_member",
        "status": "SENT",
        "expires_at": "2026-08-25T12:00:00Z",
        "created_at": "2026-08-18T12:00:00Z"
      }
    ],
    "meta": {
      "pagination": {
        "total": 1,
        "limit": 50,
        "offset": 0,
        "has_more": false
      }
    }
  }
  ```

### 5.3 Revoke Invitation
- **Current V1 Call**:
  ```ts
  DELETE /api/v1/organizations/${orgId}/invitations/${invId}
  ```
- **Authoritative V2 Backend Contract**:
  ```ts
  DELETE /api/v2/organizations/{org_id}/invitations/{invite_id}
  Headers: { Authorization: "Bearer <token>" }
  Response Envelope:
  {
    "success": true,
    "data": {
      "id": "invit_xxx",
      "status": "REVOKED",
      "revoked_at": "2026-08-19T10:00:00Z"
    },
    "message": "Invitation revoked"
  }
  ```

### 5.4 Resend Invitation
- **Current V1 Call**:
  ```ts
  POST /api/v1/organizations/${orgId}/invitations/${invId}/resend
  Body: {}
  ```
- **Authoritative V2 Backend Contract**:
  ```ts
  POST /api/v2/organizations/{org_id}/invitations/{invite_id}/resend
  Headers: { Authorization: "Bearer <token>" }
  Body: {}
  Response Envelope:
  {
    "success": true,
    "data": {
      "id": "invit_xxx",
      "status": "SENT",
      "expires_at": "2026-08-26T10:00:00Z"
    },
    "message": "Invitation resent"
  }
  ```

### 5.5 Preview Invitation
- **Current V1 Call**:
  ```ts
  GET /api/v1/organizations/invitations/preview?token=${token}
  ```
- **Authoritative V2 Backend Contract**:
  ```ts
  GET /api/v2/invitations/preview?token={raw_token}
  No Auth Header Required
  Response Envelope:
  {
    "success": true,
    "data": {
      "org_id": "org_xxx",
      "org_name": "Acme Corp",
      "org_slug": "acme",
      "target_email": "user@example.com",
      "role": "role_member",
      "expires_at": "2026-08-25T12:00:00Z"
    }
  }
  ```

### 5.6 Accept Invitation
- **Current V1 Call**:
  ```ts
  POST /api/v1/organizations/invitations/accept
  Body: { token: string }
  ```
- **Authoritative V2 Backend Contract**:
  ```ts
  POST /api/v2/invitations/accept
  Headers: { Authorization: "Bearer <token>" }
  Body: { "token": "raw_token_value" }
  Response Envelope:
  {
    "success": true,
    "data": {
      "membership_id": "memb_xxx",
      "org_id": "org_xxx",
      "org_name": "Acme Corp",
      "org_slug": "acme",
      "role_id": "role_member",
      "workspace_id": "ws_xxx"
    },
    "message": "Invitation accepted successfully"
  }
  ```

### 5.7 Decline Invitation
- **Current V1 Call**: Not implemented in frontend.
- **Authoritative V2 Backend Contract**:
  ```ts
  POST /api/v2/invitations/decline
  Headers: { Authorization: "Bearer <token>" }
  Body: { "token": "raw_token_value" }
  Response Envelope:
  {
    "success": true,
    "data": {
      "invitation_id": "invit_xxx",
      "org_id": "org_xxx",
      "status": "DECLINED"
    },
    "message": "Invitation declined"
  }
  ```

---

## 6. V1 → V2 Migration Mapping

| Operation | V1 Method & Path | Authoritative V2 Method & Path | Key Differences / Adjustments |
| :--- | :--- | :--- | :--- |
| **Create Invitation** | `POST /api/v1/organizations/{id}/invite` | `POST /api/v2/organizations/{org_id}/invitations` | Path changed from `/invite` to `/invitations`; Role mapped to `role_admin`, `role_member`, `role_viewer`. |
| **List Invitations** | `GET /api/v1/organizations/{id}/invitations` | `GET /api/v2/organizations/{org_id}/invitations` | Response uses unified `data` array; field name is `target_email` (normalized to `email` for UI). |
| **Revoke Invitation** | `DELETE /api/v1/organizations/{id}/invitations/{invId}` | `DELETE /api/v2/organizations/{org_id}/invitations/{invite_id}` | Direct 1:1 parameter mapping. |
| **Resend Invitation** | `POST /api/v1/organizations/{id}/invitations/{invId}/resend` | `POST /api/v2/organizations/{org_id}/invitations/{invite_id}/resend` | Direct 1:1 parameter mapping. Token rotated on server. |
| **Preview Invitation** | `GET /api/v1/organizations/invitations/preview?token={tok}` | `GET /api/v2/invitations/preview?token={raw_token}` | Path changed from `/api/v1/organizations/invitations/preview` to `/api/v2/invitations/preview`; returns `target_email`. |
| **Accept Invitation** | `POST /api/v1/organizations/invitations/accept` | `POST /api/v2/invitations/accept` | Path changed from `/api/v1/organizations/invitations/accept` to `/api/v2/invitations/accept`; Returns `membership_id`, `org_id`, `role_id`, `workspace_id`. |
| **Decline Invitation** | *None* | `POST /api/v2/invitations/decline` | New method `orgService.declineInvitation(token)` and optional UI button. |

---

## 7. Invitation UI Flow Analysis

### 7.1 Admin Organization Settings (`OrgMembersTab.tsx`)
1. **Permission Check**: `canManage` checks `can(V2_PERMISSIONS.MEMBER_MANAGE)` or `myRole === 'owner' || myRole === 'admin'`.
2. **Invite Bar**: Allows inputting email and choosing role (`Admin`, `Analyst`, `Viewer`). Clicking "Send Invite" runs `useInviteMember` mutation.
3. **Pending Table**: Displays pending invites with `target_email`, role badge, days until expiration (`Expires in Xd` or `Expired`), and action buttons:
   - **Resend**: Triggers `useResendInvitation` mutation with toast feedback.
   - **Revoke**: Triggers `useRevokeInvitation` mutation with toast feedback.

### 7.2 Public Invitee Acceptance (`/join/page.tsx`)
1. **Token Extraction**: Reads `token` from URL query parameter `?token=...`.
2. **Unauthenticated Public Preview**: Calls `orgService.previewInvitation(token)`:
   - If invalid/not found -> renders `Invalid invitation link` screen (HTTP 404).
   - If expired -> renders `Invitation expired` screen (HTTP 410).
3. **Authentication Check**:
   - If user is not authenticated -> renders `You've been invited` screen with organization name, role, and buttons:
     - `Create account & accept`: links to `/register?redirect=/join?token=...`
     - `Sign in to existing account`: links to `/login?redirect=/join?token=...`
   - If user is authenticated with a different email than `preview.target_email` -> renders `Account Mismatch` screen:
     - Prompts user to switch account or sign in as `{invited_email}`.
   - If user is authenticated with matching email -> renders `Accept invitation` review card with details table (Org, Role, Signed in as, Expiry).
4. **Accept Action**:
   - User clicks `Accept & join workspace`.
   - Calls `orgService.acceptInvitation(token)`.
   - On success, updates `orgStore.setOrgId(result.org_id)` and `sessionStore.applyContext({ active_org_id: result.org_id })`.
   - Displays celebratory `You're in!` screen with button `Go to dashboard`.

---

## 8. TanStack Query / Cache Analysis

### Existing Query Key Configuration
In [`src/features/orgs/hooks/use-org-members.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/hooks/use-org-members.ts):
```ts
export const orgMemberQueryKeys = {
  all: ['organization-members'] as const,
  list: (orgId: string | null | undefined) => ['organization-members', orgId] as const,
  invitations: (orgId: string | null | undefined) => ['organization-invitations', orgId] as const,
};
```

### Invalidation Mechanics
- **On Invite Success**:
  ```ts
  queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.invitations(orgId) });
  queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.list(orgId) });
  ```
- **On Revoke Success**:
  ```ts
  queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.invitations(orgId) });
  ```
- **On Resend Success**:
  ```ts
  queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.invitations(orgId) });
  ```

### Tenant Isolation Verification
- All invitation queries are strictly scoped by `orgId`: `['organization-invitations', orgId]`.
- When `orgId` is `null` or `undefined`, queries are disabled (`enabled: Boolean(orgId)`).
- When a user switches organizations, queries for the prior tenant are not fetched or leaked.

---

## 9. Security Findings

1. **Token Cryptography & Exposure**:
   - The frontend transmits the raw token via query string `?token=...` on the public `/join` route and in JSON bodies `{ "token": "..." }` to `accept` / `decline`.
   - The token is never persisted in `localStorage` or `sessionStorage`.
   - V2 responses strictly omit `token_hash` and `raw_token`, ensuring zero secret leakage to browsers.
2. **Strict Server Authority**:
   - Role permissions, seat quotas, organization state, and email matching are enforced entirely server-side.
   - Client-side role selection cannot escalate to `role_owner` (rejected with 400 by backend).
3. **Cross-Tenant Isolation**:
   - Admin operations (`create`, `list`, `revoke`, `resend`) require the user's bearer token to possess `MEMBER_MANAGE` on the specific `org_id`. Cross-tenant requests return 403.
4. **Email Spoofing Prevention**:
   - The frontend's email mismatch screen provides immediate user feedback, while the backend V2 `accept_invitation` strictly enforces that `Identity.primary_email == invitation.target_email` (returning 403 if an attacker attempts to claim another user's token).
5. **Redirect Safety**:
   - `resolvePostAuthDestination` safely handles the `/join?token=...` redirect parameter without exposing open-redirect vulnerabilities.

---

## 10. Missing or Unsupported Functionality

1. **Decline Invitation**:
   - The backend V2 supports `POST /api/v2/invitations/decline`.
   - The frontend currently has no service method or UI button to explicitly decline an invitation on `/join/page.tsx`. Adding `declineInvitation` method and an optional "Decline invitation" button improves user agency.
2. **Response Field Normalization**:
   - V2 backend returns `target_email`, while frontend `InvitationItem` interface expects `email`. Normalizing `target_email || email` in `orgService.listInvitations` and `previewInvitation` prevents undefined email displays.
3. **Role ID Normalization**:
   - V2 backend returns `role` as `role_admin`, `role_member`, `role_viewer`. Frontend `RoleBadge` should format `role_member` as `Analyst` or `Member` seamlessly using existing `mapV2RoleIdToRole`.

---

## 11. Recommended Migration Plan

### Step 1: Update API Route Constants (`src/config/api.config.ts`)
Add authoritative `INVITATIONS_V2` block:
```ts
INVITATIONS_V2: {
  CREATE: (orgId: string) => `/api/v2/organizations/${encodeURIComponent(orgId)}/invitations`,
  LIST:   (orgId: string, limit = 50, offset = 0, status?: string) =>
    `/api/v2/organizations/${encodeURIComponent(orgId)}/invitations?limit=${limit}&offset=${offset}${status ? `&status=${encodeURIComponent(status)}` : ''}`,
  REVOKE: (orgId: string, inviteId: string) => `/api/v2/organizations/${encodeURIComponent(orgId)}/invitations/${encodeURIComponent(inviteId)}`,
  RESEND: (orgId: string, inviteId: string) => `/api/v2/organizations/${encodeURIComponent(orgId)}/invitations/${encodeURIComponent(inviteId)}/resend`,
  PREVIEW: (token: string) => `/api/v2/invitations/preview?token=${encodeURIComponent(token)}`,
  ACCEPT:  '/api/v2/invitations/accept',
  DECLINE: '/api/v2/invitations/decline',
},
```

### Step 2: Update Organization Service (`src/features/orgs/services/org.service.ts`)
- Migrate `inviteMember`, `listInvitations`, `revokeInvitation`, `resendInvitation`, `previewInvitation`, and `acceptInvitation` to use `API_ENDPOINTS.INVITATIONS_V2`.
- Add `declineInvitation(token: string): Promise<void>`.
- Normalize `target_email` to `email` in returned data for seamless UI consumption.
- Map outgoing role strings (`admin` -> `role_admin`, `analyst` -> `role_member`, `viewer` -> `role_viewer`).

### Step 3: Update Invitation Interfaces (`src/features/orgs/hooks/use-org-members.ts`)
- Update `InvitationItem` to include `target_email?: string; status?: string;`.
- Add `useDeclineInvitation` mutation hook.

### Step 4: Update `/join/page.tsx` & `OrgMembersTab.tsx`
- Ensure `preview.target_email || preview.email` is used everywhere for email display.
- Add optional "Decline invitation" action button on preview screen.

### Step 5: Test & Verify
- Update and run Node.js contract test suite `src/tests/org-members-v2.test.mjs`.
- Verify full TypeScript typecheck (`npx tsc --noEmit`).

---

## 12. Files That Will Need Modification

1. [`src/config/api.config.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/config/api.config.ts)
2. [`src/features/orgs/services/org.service.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/services/org.service.ts)
3. [`src/features/orgs/hooks/use-org-members.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/hooks/use-org-members.ts)
4. [`src/app/join/page.tsx`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/app/join/page.tsx)
5. [`src/tests/org-members-v2.test.mjs`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/tests/org-members-v2.test.mjs)

---

## 13. Verification Plan

1. **Static Analysis & TypeScript Compilation**:
   ```bash
   npx tsc --noEmit
   ```
2. **Contract & Regression Unit Tests**:
   ```bash
   node src/tests/org-members-v2.test.mjs
   ```
3. **Backend Integration Regression**:
   ```bash
   PYTHONPATH=.:./venv/lib/python3.12/site-packages python3.12 -m pytest app/tests/test_v2_organization_invitations.py -v
   ```

---

## 14. Risks & Compatibility Concerns

| Risk / Concern | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| **Field name difference (`target_email` vs `email`)** | Low | `orgService` normalizer assigns `email: raw.target_email \|\| raw.email` ensuring backwards compatibility. |
| **Role naming (`role_member` vs `analyst`)** | Low | `mapV2RoleIdToRole` already translates `role_member` to `analyst` for display and `mapRoleToV2RoleId` maps `analyst` to `role_member`. |
| **Token in query string on preview** | Low | Expected standard pattern for email invite links; token is short-lived, single-use, rotated upon resend, and verified server-side. |

---

## 15. Audit Summary & Verdict

- **Active V1 Invitation API References Discovered**: **6**
- **Discovery Status**: Completed without modifying any frontend source code.

### Final Discovery Verdict
**`READY FOR IMPLEMENTATION`**
