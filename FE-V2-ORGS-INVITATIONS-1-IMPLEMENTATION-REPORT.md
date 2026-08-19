# FE-V2-ORGS-INVITATIONS-1 — Implementation Report: V2 Organization Invitations Frontend Migration

## 1. Summary

The frontend organization invitation system for Pentoolkit V2 has been completely migrated from legacy V1 endpoints to the authoritative V2 invitation APIs in strict adherence with [`FE-V2-ORGS-INVITATIONS-1-DISCOVERY-REPORT.md`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/FE-V2-ORGS-INVITATIONS-1-DISCOVERY-REPORT.md).

All active frontend invitation flows—admin invitation creation, listing with pagination, resending, revoking, public token preview, authenticated acceptance, and explicit invitation decline—now run against the authoritative `/api/v2/organizations/{org_id}/invitations` and `/api/v2/invitations/*` endpoints.

Zero active V1 invitation references remain in application code.

---

## 2. Files Changed

| File | Nature of Change | Summary of Modifications |
| :--- | :--- | :--- |
| [`src/config/api.config.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/config/api.config.ts) | Modified | Added authoritative `INVITATIONS_V2` configuration block (`CREATE`, `LIST`, `REVOKE`, `RESEND`, `PREVIEW`, `ACCEPT`, `DECLINE`) with strict `encodeURIComponent` parameter safety. Removed 6 legacy V1 invitation endpoints from `ORGS`. |
| [`src/features/orgs/services/org.service.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/services/org.service.ts) | Modified | Updated `inviteMember`, `listInvitations`, `revokeInvitation`, `resendInvitation`, `previewInvitation`, and `acceptInvitation` to target `INVITATIONS_V2`. Added `declineInvitation(token)`. Implemented `target_email -> email` normalization and V2 role ID mapping (`role_admin`, `role_member`, `role_viewer`). |
| [`src/features/orgs/hooks/use-org-members.ts`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/features/orgs/hooks/use-org-members.ts) | Modified | Extended `InvitationItem` interface with `target_email?: string` and `status?: string`. Added `useDeclineInvitation(orgId)` mutation hook with tenant-scoped cache invalidation. |
| [`src/app/join/page.tsx`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/app/join/page.tsx) | Modified | Normalized `target_email` handling, added explicit "Decline invitation" action button, and introduced a clear terminal `'declined'` screen without automatic retries. |
| [`src/components/ui/ptk/badges/OrgBadges.tsx`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/components/ui/ptk/badges/OrgBadges.tsx) | Modified | Updated `RoleBadge` to handle both canonical V2 role IDs (`role_owner`, `role_admin`, `role_member`, `role_viewer`) and display labels seamlessly. |
| [`src/tests/org-members-v2.test.mjs`](file:///home/akshay/Documents/ptk-v2-prod/ptk-frontend/src/tests/org-members-v2.test.mjs) | Modified | Added comprehensive assertion suite (21 unit and contract tests) covering V2 endpoints, encoding, cache isolation, normalization, decline flows, and legacy V1 removal. |

---

## 3. V1 → V2 Migration Mapping

| Feature | Legacy V1 Endpoint | Authoritative V2 Endpoint | Frontend Implementation |
| :--- | :--- | :--- | :--- |
| **Create Invitation** | `POST /api/v1/organizations/{id}/invite` | `POST /api/v2/organizations/{org_id}/invitations` | `orgService.inviteMember(orgId, { email, role })` maps role via `mapRoleToV2RoleId` (`admin` -> `role_admin`, `analyst` -> `role_member`, `viewer` -> `role_viewer`). |
| **List Invitations** | `GET /api/v1/organizations/{id}/invitations` | `GET /api/v2/organizations/{org_id}/invitations?limit=50&offset=0` | `orgService.listInvitations(orgId)` unwraps paginated envelope and normalizes `target_email -> email`. |
| **Revoke Invitation** | `DELETE /api/v1/organizations/{id}/invitations/{invId}` | `DELETE /api/v2/organizations/{org_id}/invitations/{invite_id}` | `orgService.revokeInvitation(orgId, invId)` with URI-encoded identifiers. |
| **Resend Invitation** | `POST /api/v1/organizations/{id}/invitations/{invId}/resend` | `POST /api/v2/organizations/{org_id}/invitations/{invite_id}/resend` | `orgService.resendInvitation(orgId, invId)` with URI-encoded identifiers. |
| **Preview Invitation** | `GET /api/v1/organizations/invitations/preview?token={tok}` | `GET /api/v2/invitations/preview?token={raw_token}` | `orgService.previewInvitation(token)` with encoded query parameter; returns `{ org_id, org_name, org_slug, role, target_email, email, expires_at }`. |
| **Accept Invitation** | `POST /api/v1/organizations/invitations/accept` | `POST /api/v2/invitations/accept` | `orgService.acceptInvitation(token)` passes `{ token }`; returns `{ membership_id, org_id, org_name, org_slug, role_id, workspace_id }`. |
| **Decline Invitation** | *N/A (Not implemented)* | `POST /api/v2/invitations/decline` | `orgService.declineInvitation(token)` passes `{ token }`; returns `{ invitation_id, org_id, status }`. |

---

## 4. Invitation UI & Lifecycle Flows

### 4.1 Admin Invitation Lifecycle (`OrgMembersTab.tsx`)
- **Permission Check**: Gated by `V2_PERMISSIONS.MEMBER_MANAGE` or owner/admin roles.
- **Invitation Creation**: `InviteBar` sends email and mapped V2 role.
- **Pending Table**: Displays invitation recipient email, role badge (`RoleBadge`), days until expiry, and action buttons (`Resend`, `Revoke`).
- **Cache Invalidation**: On invite, revoke, or resend success, TanStack query cache `['organization-invitations', orgId]` is invalidated.

### 4.2 Public Invitee Acceptance Lifecycle (`/join/page.tsx`)
```
[User clicks email link: /join?token=raw_token]
                        │
                        ▼
            [Public Preview GET]
        /api/v2/invitations/preview
                        │
         ┌──────────────┴──────────────┐
         ▼                             ▼
   Token Valid                   Token Invalid / Expired
   (renders preview details)     (renders 404 / 410 screen)
         │
         ▼
   [Auth Status Check]
         ├── Unauthenticated ──► Prompt Sign in / Register (redirect preserved: /join?token=...)
         ├── Email Mismatch  ──► Prompt "Sign in as {invited_email}"
         └── Email Matches   ──► Render Accept / Decline Options
                                       │
                        ┌──────────────┴──────────────┐
                        ▼                             ▼
                 [User Accepts]                [User Declines]
            POST /api/v2/invitations/accept  POST /api/v2/invitations/decline
                        │                             │
                        ▼                             ▼
             Apply Active Org Context           Render Terminal
             & Route to /dashboard             "Invitation Declined"
```

---

## 5. Security Controls & Hardening

1. **Zero Secret Persistence**:
   - Invitation tokens are never stored in `localStorage` or `sessionStorage`.
   - Tokens exist transiently only in URL search parameters and in-memory React state during the preview/accept/decline flow.
2. **Zero Sensitive Field Exposure**:
   - `token_hash` and internal cryptographic materials are never exposed in frontend models or API responses.
3. **Strict Server-Side Authorization**:
   - Client role selection cannot elevate permissions beyond server policies.
   - Admin management routes require valid bearer tokens possessing `MEMBER_MANAGE` for the targeted `org_id`.
4. **Tenant Isolation in Query Cache**:
   - Query keys are strictly scoped: `['organization-invitations', orgId]`.
   - Queries are disabled whenever `orgId` is missing (`enabled: Boolean(orgId)`), preventing cross-tenant data leaks.
5. **URL Parameter Encoding**:
   - All dynamic parameters (`orgId`, `inviteId`, `token`) are safely encoded via `encodeURIComponent`.
6. **Email Mismatch Protection**:
   - Client detects mismatches between `Identity.primary_email` and `invitation.target_email`, preventing erroneous acceptance attempts before the server-enforced 403.

---

## 6. Test Suite & Verification Results

### 6.1 Node.js Contract & Integration Tests
Ran `node --test src/tests/org-members-v2.test.mjs` and all suites via `node --test src/tests/*.test.mjs`:

```
✔ 1. V2 membership list URL builder matches authoritative contract
✔ 2. V2 membership GET URL builder uses /api/v2/memberships/{id}
✔ 3. V2 membership update URL builder uses /api/v2/memberships/{id}
✔ 4. V2 membership delete URL builder uses /api/v2/memberships/{id}
✔ 5. V2 membership create URL builder uses /api/v2/memberships?scope_id={orgId}
✔ 6. V2 CREATE invitation endpoint matches /api/v2/organizations/{org_id}/invitations
✔ 7. V2 LIST invitation endpoint matches /api/v2/organizations/{org_id}/invitations with pagination
✔ 8. V2 REVOKE invitation endpoint matches DELETE /api/v2/organizations/{org_id}/invitations/{invite_id}
✔ 9. V2 RESEND invitation endpoint matches POST /api/v2/organizations/{org_id}/invitations/{invite_id}/resend
✔ 10. V2 PREVIEW invitation endpoint matches GET /api/v2/invitations/preview?token={raw_token}
✔ 11. V2 ACCEPT invitation endpoint matches POST /api/v2/invitations/accept
✔ 12. V2 DECLINE invitation endpoint matches POST /api/v2/invitations/decline
✔ 13. No active V1 invitation references remain in application code
✔ 14. No active V1 member-list / update / delete calls in primary member components
✔ 15. Role ID mapping correctly maps role_admin, role_member, and role_viewer
✔ 16. target_email is normalized to email in service layer
✔ 17. Query keys strictly contain orgId for invitation and member cache isolation
✔ 18. Invitation query is disabled when orgId is missing or falsy
✔ 19. Mutations invalidate tenant-scoped invitation cache
✔ 20. Join page supports public preview, authenticated accept, email mismatch, and decline
✔ 21. FindingAssigneeControl consumes V2 member model seamlessly

Total Test Suites: 12
Total Tests Passed: 123
Total Tests Failed: 0
```

### 6.2 TypeScript Compilation Check
Ran `npm run type-check` (`tsc --noEmit`):
- **Result**: `0 errors, exit code 0`.

### 6.3 Static V1 Elimination Audit
Ran `grep -R "/api/v1/organizations.*invitation" src/` and `grep -R "/api/v1/organizations.*invite" src/`:
- **Result**: **0 active references** in application source files.

### 6.4 Backend Integration Tests
Ran backend pytest suite:
- **Result**: `21/21 passed, exit code 0`.

---

## 7. Known Limitations

- **Email Delivery Mechanism**: The frontend passes invitation requests to backend V2, which creates invitation records and dispatches email notifications via the configured email provider. If SMTP or background worker services are unconfigured in a dev environment, tokens can still be retrieved directly via backend logs or database for verification.

---

## 8. Final Verdict

**`PASS`**
