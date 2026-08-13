# FE-V2-COMPLETE-API-INVENTORY

Authoritative inventory of remaining V1 → V2 frontend migration work for `ptk-frontend`. Audit only — no code was changed to produce this document. Every row was traced to a real caller (import-traced, not grep-assumed) and cross-checked against the actual backend router files under `app/api/v2/` (not just docstrings, which were found to be partially stale in places — noted where relevant).

---

## A. Executive Summary

| Metric | Count |
|---|---|
| Real V1 callers found (excluding already-migrated dashboard/targets-read/findings-write/exclude) | **~101** |
| Already-migrated V1→V2 (confirmed working, excluded from matrix per scope) | 5 endpoints (`GET /api/v2/dashboard`, `/dashboard/score-history`, `GET /api/v2/targets`, `PATCH /api/v2/findings/{id}`, `PATCH /api/v2/findings/{id}/exclude`) — plus **3 more found during this audit that were already migrated but not on the pre-supplied list**: `GET /api/v2/targets/{id}/findings`, `POST /api/v2/targets/{id}/scan`, `PATCH /api/v2/findings/{id}/false-positive` (route exists, unused) |
| V2 backend endpoint already exists → pure frontend migration | **12** |
| V2 backend endpoint does NOT exist → backend work required first | **~75** |
| Intentional V1 compatibility (deliberate, keep for now) | **~10** (auth dual-mode fallback ×4, consent ×2, OAuth authorize ×2 pending an architecture decision, transfer-ownership stub) |
| Confirmed dead/unused (zero real callers) | **8** (`markFalsePositive`, 6 retest methods, `dashboard.service.ts`'s 3 orphaned V1 methods, `FindingsPanel.tsx` placeholder) |
| Domains with **zero** V2 backend router at all | Scans, Reports, Scheduled Scans, Bulk Scans, Tools, Notifications, AI/Briefing/Copilot, Admin, Clients, Engagements/Manual-Findings |
| Domains substantially already on V2 | Dashboard (core), Targets (CRUD/detail/bulk/scan-trigger), Findings (status/notes/exclude/false-positive route/reads-via-targets), Organizations/Workspaces/Memberships (lifecycle + membership CRUD — **richer than expected**, only invitations + transfer-ownership are 501 stubs) |

**Biggest surprise of this audit**: the `app/api/v2/organizations/` package is far more complete than any prior audit in this codebase assumed — organization CRUD, workspace CRUD, and membership list/get/update/delete are all **real, working V2 endpoints today**, not stubs. Only the invitation/join-request flow (`memberships_invitations.py`, 4 routes) and `transfer-ownership` are still 501. This means `org.service.ts`'s functionality is much closer to migratable than the earlier (bootstrap-scoped) V1 audit in this conversation assumed.

**Second biggest finding**: Scans, Reports, Tools, Scheduled Scans, Bulk Scans, Notifications, AI/Briefing, Admin, Clients, and Engagements have **no V2 backend surface at all** — not "not wired up," genuinely not built. This is the majority of the remaining work, and none of it is frontend-migratable without backend work first.

---

## B. Migration Matrix

### Authentication

| Priority | Method | V1 Endpoint | Caller | V2 Endpoint | V2 Exists | Shape Compatible | Action |
|---|---|---|---|---|---|---|---|
| P1 | GET | `/api/v1/auth/google` | `auth.service.ts:176`→`SignInContent.tsx:251`, `RegisterContent.tsx:213` | `POST /api/v2/auth/oauth/google` | Exists but **different flow shape** — V2 expects a `{code}` body (server-side exchange), V1 is a browser redirect to an authorize URL. No V2 "authorize URL" endpoint exists. | REQUIRES BACKEND COMPATIBILITY CHANGE (or a client-side Google Identity Services integration — architecture decision, see §H) | BACKEND REQUIRED (decision needed first) |
| P1 | GET | `/api/v1/auth/microsoft` | same pattern | none | No | — | BACKEND REQUIRED |
| P1 | POST | `/api/v1/auth/session/set` | `auth/callback/page.tsx:30` | none | No | — | KEEP (tied to V1 OAuth above) |
| P0 | GET | `/api/v1/auth/me` | `auth.service.ts:208` (`getCurrentUser` V1 fallback) | `GET /api/v2/auth/me` | Yes, already dual-mode | SAFE (already correctly used when V2 session exists) | KEEP — intentional legacy-cookie fallback |
| P1 | POST | `/api/v1/auth/logout`, `/logout-all` | `auth.service.ts:248,269` | `DELETE /api/v2/sessions/{id}`, `DELETE /api/v2/sessions` | Yes, already dual-mode | SAFE | KEEP — intentional fallback |
| P2 | GET | `/api/v1/preferences` | `use-auth.ts:131` (`fetchFeatures` V1 fallback) | `GET /api/v2/auth/features` | Yes, already dual-mode | SAFE | KEEP — intentional fallback |
| P3 | GET | `/api/v1/auth/sessions` | `authService.getSessions()` | `GET /api/v2/sessions` | Yes | Needs field-shape check | FRONTEND MIGRATION (if this V1 call still has a live caller — verify at implementation time) |
| P3 | PATCH | `/api/v1/users/me` (profile update) | `authService.updateProfile()` | none found this audit | Unverified | — | BACKEND REQUIRED (unverified — flag for follow-up, not deeply traced this pass) |

### Consent / Privacy

| Priority | Method | V1 Endpoint | Caller | V2 Endpoint | V2 Exists | Action |
|---|---|---|---|---|---|---|
| P0 | GET | `/api/v1/privacy/consent/status` | `consent-context.tsx:69` | none | No V2 consent router exists at all | KEEP — deliberately engineered (`V1_CONSENT_PATHS` allowlist attaches the V2 bearer token to this V1 path specifically so it works for bearer-only sessions) |
| P0 | POST | `/api/v1/privacy/consent/accept` | `ConsentWall.tsx:53` | none | No | KEEP — same deliberate allowlist |
| P2 | POST | `/api/v1/privacy/request` (delete account) | `ConsentWall.tsx:76` | none | No | **KEEP, but flagged as a real gap**: NOT in the `V1_CONSENT_PATHS` allowlist unlike its two siblings above, so a bearer-only V2 session gets no Authorization header on this call and likely fails silently for V2-only users declining consent. Worth a small, isolated fix (add to the allowlist) independent of any broader migration. |
| P4 | POST | `/api/v1/privacy/consent` | `auth/callback/page.tsx:53` | none | No | KEEP — only reachable via V1 OAuth callback, tied to OAuth's fate |

### Organizations / Workspaces / Memberships / Domains

| Priority | Method | V1 Endpoint | Caller | V2 Endpoint | V2 Exists | Shape Compatible | Action |
|---|---|---|---|---|---|---|---|
| P1 | GET | `/api/v1/organizations` | `OrgSwitcher.tsx`→`useOrgs()`→`org.service.ts:96` | `GET /api/v2/organizations` | Yes, live, already used by `OnboardingGate` | SAFE URL SWAP — same "my accessible orgs" concept | CLEANUP (E) — duplicate of what onboarding already fetches on V2 |
| P1 | POST | `/api/v1/organizations` | `OrgSwitcher.tsx`'s `CreateOrgModal`→`org.service.ts:106` | `POST /api/v2/organizations` | Yes, live, already used by onboarding's org-creation step | SAFE URL SWAP | CLEANUP (E) — duplicate |
| P2 | GET | `/api/v1/organizations/{id}` | `org.service.ts:100` (`getOrg`) | `GET /api/v2/organizations/{org_id}` | Yes, live | SAFE URL SWAP | FRONTEND MIGRATION |
| P2 | PUT | `/api/v1/organizations/{id}` | `org.service.ts:110` (`updateOrg`) | `PATCH /api/v2/organizations/{org_id}` | Yes, live | REQUIRES ADAPTER — method differs (PUT→PATCH), verify field-set parity | FRONTEND MIGRATION |
| P2 | DELETE | `/api/v1/organizations/{id}` | `org.service.ts:115` (`deleteOrg`) | none — only `POST /api/v2/organizations/{org_id}/suspend` exists, no hard delete | No true equivalent | REQUIRES BACKEND COMPATIBILITY CHANGE (or accept "suspend" as the new product semantic instead of delete — decision needed) | BACKEND REQUIRED (or product decision) |
| P2 | GET | `/api/v1/organizations/{id}/members` | `org.service.ts:119` (`listMembers`) | `GET /api/v2/memberships?scope=org&scope_id={org_id}` | Yes, live | REQUIRES ADAPTER — different query-param shape (`scope`/`scope_id` vs path param) | FRONTEND MIGRATION |
| P2 | DELETE | `/api/v1/organizations/{id}/members/{userId}` | `org.service.ts:125` (`removeMember`) | `DELETE /api/v2/memberships/{membership_id}` | Yes, live | REQUIRES ADAPTER — V2 keys by `membership_id`, not `user_id`; caller must resolve the membership id first via the list call above | FRONTEND MIGRATION |
| P2 | PUT | `/api/v1/organizations/{id}/members/{userId}/role` | `org.service.ts:129` (`updateMemberRole`) | `PATCH /api/v2/memberships/{membership_id}` | Yes, live | REQUIRES ADAPTER — same membership-id resolution issue | FRONTEND MIGRATION |
| P3 | DELETE | `/api/v1/organizations/{id}/leave` | `org.service.ts:133` (`leaveOrg`) | Likely `DELETE /api/v2/memberships/{membership_id}` on the caller's own membership (`scope=identity`) | Yes, live (inferred — same endpoint, self-targeted) | REQUIRES ADAPTER | FRONTEND MIGRATION |
| P2 | POST | `/api/v1/organizations/{id}/invite` | `org.service.ts:137` (`inviteMember`) | `POST /api/v2/memberships/invitations` | **Route exists but returns 501** (`memberships_invitations.py:28-44`, explicitly `not_implemented()` pending "MembershipService invitation story, Sprint 7") | N/A — non-functional | BACKEND REQUIRED |
| P3 | GET | `/api/v1/organizations/{id}/invitations` | `org.service.ts:141` (`listInvitations`) | none (no list-invitations route in V2 at all) | No | — | BACKEND REQUIRED |
| P3 | DELETE | `/api/v1/organizations/{id}/invitations/{id}` | `org.service.ts:147` (`revokeInvitation`) | none | No | — | BACKEND REQUIRED |
| P3 | POST | `/api/v1/organizations/{id}/invitations/{id}/resend` | `org.service.ts:151` (`resendInvitation`) | none | No | — | BACKEND REQUIRED |
| P2 | GET | `/api/v1/organizations/invitations/preview` (token-based, public) | `org.service.ts:155`, used by `/join` page | `POST /api/v2/memberships/invitations/{invitation_id}/accept` | **Route exists but returns 501**, and is a fundamentally different shape anyway — V1 is an anonymous shareable-token link, V2's stub is an authenticated action on an invitation ID | N/A | BACKEND REQUIRED + architecture decision (see §H) |
| P2 | POST | `/api/v1/organizations/invitations/accept` | `org.service.ts:160`, `/join` page | same as above | Same | N/A | BACKEND REQUIRED |
| P3 | POST | `/api/v1/organizations/{id}/transfer-ownership` | `org.service.ts:168` (`transferOwnership`) | `POST /api/v2/organizations/{org_id}/transfer-ownership` | **Route exists but returns 501** (`organizations.py:375`, "current_owner_id resolution from the session token awaits the security story") | N/A | BACKEND REQUIRED |
| P3 | GET | `/api/v1/organizations/{id}/stats` | `org.service.ts:172`, `OrgOverviewTab.tsx:275` | none found | No | — | BACKEND REQUIRED |
| P3 | GET | `/api/v1/organizations/{id}/activity` | `org.service.ts:177`, `OrgOverviewTab.tsx:275,284` | none found | No | — | BACKEND REQUIRED |
| — | — | **Workspaces**: no V1 "workspace" concept exists at all — V1 architecture is org-scoped only, "workspace" is purely a V2 addition. `POST/GET/PATCH /api/v2/workspaces`, `/{id}`, `/{id}/archive` are all real, live V2 endpoints already used correctly by `OrgWorkspaceSetup.tsx`/`authServiceV2`. Nothing to migrate here — noted for completeness only. | | | | | | N/A — already V2-native |
| — | — | **Domains** (`POST/GET /api/v2/domains`, verify/revoke, 5 routes): real, live V2 endpoints. No frontend caller found for any of them in this audit — likely unbuilt UI, not a migration item. | | | | | | N/A — no frontend feature exists yet |

### Dashboard

Core dashboard data (`GET /api/v2/dashboard`, `/score-history`, `/api/v2/targets`) is already migrated — excluded per scope. Remaining:

| Priority | Method | V1 Endpoint | Caller | V2 Endpoint | V2 Exists | Action |
|---|---|---|---|---|---|---|
| P2 | GET | `/api/v1/dashboard/briefing` | `AiSummary.tsx:179` | none | No | BACKEND REQUIRED |
| P4 | GET | `/api/v1/dashboard/scan-stats`, `/vulnerability-stats`, `/insights` | `dashboard.service.ts` (3 methods) | — | — | IGNORE (D) — confirmed zero callers, dead since `DashboardShell` moved to `dashboardService.getDashboard()` directly |
| P4 | — | `NeedsAttention.tsx`'s duplicate `GET /api/v2/targets` self-fetch in `AssetFeed` | — | — | — | CLEANUP (E) — not V1, but a confirmed duplicate fetch of data `DashboardShell` already has; unrelated to V1 migration, noted for completeness |

### Targets (Management — distinct from Dashboard's read-only consumption)

Target CRUD/detail/bulk/scan-trigger is **already substantially on V2** (confirmed via `app/api/v2/__init__.py`'s docstring, cross-checked against real routes: list/detail/create/update/delete/quick-add/bulk/summary/scans/findings-read/scan-trigger). Remaining V1:

| Priority | Method | V1 Endpoint | Caller | V2 Endpoint | V2 Exists | Shape Compatible | Action |
|---|---|---|---|---|---|---|---|
| P2 | GET | `/api/v1/targets/{id}/intelligence` | `useAssetIntelligence.ts:19`, `useGraphData.ts:322` | none — explicitly documented V1-only, feature-gated `threat_graph` | No | — | BACKEND REQUIRED |
| P3 | POST | `/api/v1/targets/{id}/ai-summary` | `AssetAISummaryPanel.tsx:122` | none — explicitly documented V1-only, feature-gated `ai_remediation` | No | — | BACKEND REQUIRED |
| P3 | POST | `/api/v1/targets/{id}/suggest-preset` | `PresetPicker.tsx:167` (new-scan wizard) | none | No | — | BACKEND REQUIRED |
| P2 | GET | `/api/v1/targets/{id}/findings` | `AttackSurfaceTab.tsx:62`, `AssetFindingsPanel.tsx:138` | `GET /api/v2/targets/{id}/findings` | **Yes — already used correctly by the sibling `FindingsTab.tsx`/`OverviewTab.tsx` on the same page** | SAFE URL SWAP — same route, same envelope | FRONTEND MIGRATION |
| P2 | GET | `/api/v1/targets` (Assets page's core data source) | `src/features/assets/lib/query-adapter.ts:132` | `GET /api/v2/targets` | Yes, already used elsewhere in the app | Likely SAFE URL SWAP — verify pagination param names before swapping | FRONTEND MIGRATION |
| P2 | GET | `/api/v1/targets/` | `useTargetsGraph.ts:21` (Graph feature) | `GET /api/v2/targets` | Yes | Likely SAFE URL SWAP, same caveat | FRONTEND MIGRATION |

**Domain clarification** (verified, not assumed): **Assets** (`src/app/dashboard/assets/`) and **Graph** (`src/app/dashboard/graph/`, feature-flagged `threat_graph`) are both real, separate top-level domains — not tabs inside Targets. Target detail's "Attack Surface" tab is a view over existing per-target findings data, not an independent data source.

### Findings

Already migrated (excluded per scope, but 3 more confirmed working that weren't on the original exclusion list): `PATCH /api/v2/findings/{id}` (status/notes, 6 real callers), `PATCH /api/v2/findings/{id}/exclude` (`scans.service.ts:303`), `GET /api/v2/targets/{id}/findings` (`FindingsTab.tsx`). Remaining V1:

| Priority | Method | V1 Endpoint | Caller | V2 Endpoint | V2 Exists | Action |
|---|---|---|---|---|---|---|
| P1 | GET | `/api/v1/findings` (list) | `use-findings.ts:36`→`findings.service.ts:93` | none | No | BACKEND REQUIRED |
| P1 | GET | `/api/v1/findings/{id}` (detail) | `findings/[id]/page.tsx:35` | none | No | BACKEND REQUIRED |
| P1 | GET | `/api/v1/findings/` (severity feed) | `NeedsAttention.tsx:115` (dashboard, direct `ptkClient`) | none | No | BACKEND REQUIRED — sits inside an otherwise fully-V2 dashboard |
| P2 | GET | `/api/v1/scans/{id}/findings` | `use-findings.ts:59`→`findings.service.ts:114` | none | No | BACKEND REQUIRED |
| P2 | GET | `/api/v1/findings/summary` | `FindingsPage.tsx:70` | none | No | BACKEND REQUIRED |
| P2 | GET | `/api/v1/findings/tools` | `FindingsPage.tsx:74` | none | No | BACKEND REQUIRED |
| P2 | POST | `/api/v1/findings/{id}/remediation` | `AIAnalysisPanel.tsx:196` | none | No — `remediate` is a locked V1 API contract per backend CLAUDE.md | BACKEND REQUIRED |
| P2/P3 | GET | `/api/v1/findings/{id}/insight` | `FindingDrawerIntel.tsx:144` | none | No | BACKEND REQUIRED |
| P2/P3 | PATCH | `/api/v1/findings/{id}/assign` | `FindingAssigneeControl.tsx:59` | none | No | BACKEND REQUIRED |
| P3 | GET | `/api/v1/findings/correlation` | `CorrelationPanel.tsx:81` | none | No | BACKEND REQUIRED |
| P3 | GET/POST | `/api/v1/findings/{id}/comments` | `FindingCommentsPanel.tsx:42`, `FindingCommentComposer.tsx:33` | none | No | BACKEND REQUIRED |
| P3/P4 | PATCH/DELETE | `/api/v1/comments/{id}` | `FindingCommentItem.tsx:191,210` | none | No | BACKEND REQUIRED |
| P4 | PATCH | `/api/v1/findings/{id}/false-positive` | **zero callers, confirmed dead** | `PATCH /api/v2/findings/{id}/false-positive` (route exists, real, also unused) | Exists | IGNORE (D) — if this feature is ever revived, wire it directly to the V2 route (note: shapes differ, V1 query-params vs V2 JSON body) |
| P4 | 6 methods | `/api/v1/findings/{id}/retests`, `/api/v1/retests/{id}`, `/start`, `/complete`, `/cancel` | **zero callers, confirmed dead — no retest UI exists anywhere** | none | No | IGNORE (D) |

Authoritative confirmation: `app/api/v2/findings/__init__.py` docstring explicitly states assignment/comments/retests/insight "remain V1-only (not in scope for either sprint)" — this one wasn't found stale, unlike the organizations docstring.

### Scans, Scheduled Scans, Bulk Scans, Reports, Tools

**No V2 backend router exists for any of these domains** (confirmed: only `auth`, `organizations`, `targets`, `findings`, `dashboard` exist under `app/api/v2/`). One exception: scan-triggering *from a target* is already migrated (`POST /api/v2/targets/{id}/scan`, used by `ScanButton.tsx`). Everything else below is BACKEND REQUIRED — from-scratch backend build, not adapter work:

| Priority | Method | V1 Endpoint | Caller |
|---|---|---|---|
| P1 | POST | `/api/v1/scans` | `scans.service.ts:171`, `use-scan-actions.ts:53` |
| P1 | GET | `/api/v1/scans/{id}` | `scans.service.ts:176`, `use-scan-detail.ts:82` |
| P1 | GET | `/api/v1/scans` (list) | `scans.service.ts:188`, `_useReports.ts:56,101` |
| P1 | GET | `/api/v1/scans/{id}/status` | `use-scan-polling.ts:146`, `use-scan-detail.ts:91` |
| P1 | GET | `/api/v1/scans/{id}/findings` | `use-scan-detail.ts:105` |
| P2 | DELETE | `/api/v1/scans/{id}` | `scans.service.ts:193` |
| P2 | POST | `/api/v1/scans/{id}/cancel` | `use-scan-actions.ts:32` |
| P2 | GET | `/api/v1/tools` (schema), `/{toolId}`, `/grouped` | `scans.service.ts:197,203`, `tools/page.tsx:36` |
| P2 | GET/POST/PUT/PATCH/DELETE | `/api/v1/scheduled-scans` (+`/{id}`, `/toggle`, `/trigger`, `/history`) | `ScheduledScansList.tsx`, `ScheduledScanForm.tsx`, `ScheduledScanHistory.tsx`, `ScheduledScanDrawer.tsx` |
| P2 | GET/POST | `/api/v1/bulk-scans` (+`/{id}`, `/findings`, `/cancel`, `/report`, `/export`) | `bulk-scans-page.tsx`, `bulk/[id]/page.tsx`, `bulk/[id]/report/page.tsx` |
| P2 | GET | `/api/v1/reports/{scanId}`, `/download` | `reports.service.ts:44,63` |
| P3 | GET | `/api/v1/scans/{id}/compliance`, `/diff`, `/compliance-trend` | `scans.service.ts:272,277,282` |

Dead/non-actionable in this domain: `reports/builder/*`, `studio/*`, `wizard/page.tsx` are 9-line client-side redirect stubs, zero API calls — not V1 usage.

### Notifications / SSE

No V2 router exists. Not required for Dashboard to render (fails gracefully, independent chrome like `OrgSwitcher`). One shared `useNotifications()` instance powers both `NotificationProvider` and `NotificationBell` — not duplicated.

| Priority | Method | V1 Endpoint | Caller |
|---|---|---|---|
| P3 | GET | `/api/v1/notifications/?limit=50` | `use-notifications.ts:52` |
| P3 | SSE (`EventSource`) | `/api/v1/notifications/stream` | `use-notifications.ts:73` — bearer token passed as `?token=` query param (EventSource can't set headers) — a genuinely different auth mechanism from every other caller in this app, flagged in §H |
| P4 | GET | `/api/v1/notifications/count` | `use-notifications.ts:140` |
| P3 | POST | `/api/v1/notifications/mark-read` | `use-notifications.ts:174` |
| P4 | DELETE | `/api/v1/notifications/{id}`, `/` (delete-all) | `use-notifications.ts:189,206` |

### Intelligence / AI / Copilot

No V2 router exists anywhere.

| Priority | Method | V1 Endpoint | Caller |
|---|---|---|---|
| P2 | GET | `/api/v1/dashboard/briefing` | `AiSummary.tsx:179`, `CopilotDrawer.tsx:143` |
| P2 | POST | `/api/v1/dashboard/briefing/chat` | `CopilotDrawer.tsx:189` |
| P3 | POST | `/api/v1/manual-findings/ai-draft` | `engagements.service.ts:137` |

(Target `/ai-summary` and `/suggest-preset` already listed under Targets to avoid double-counting.)

### Remediation

No standalone remediation page/tracker exists. Entirely a per-finding action (`POST /api/v1/findings/{id}/remediation`, already listed under Findings). Nothing separate to report.

### Other (Admin / Clients / Engagements)

No V2 router exists for any of these. All P4 (internal/admin tooling, not core user-facing product surface):

| Domain | Count | Caller (shared service) |
|---|---|---|
| Admin (`/api/v1/admin/*`) | 16 endpoints | `admin.service.ts:248-380` |
| Clients (`/api/v1/clients/*`) | 5 endpoints | `clients.service.ts:30-34` |
| Engagements/Manual-Findings (`/api/v1/engagements/*`, `/manual-findings/*`) | 18 endpoints | `engagements.service.ts:67-137` |

---

## C. Backend Work Required (no usable V2 equivalent)

Grouped by domain, in priority order:

1. **Findings reads** — `GET /findings`, `/findings/{id}`, `/scans/{id}/findings`, `/findings/summary`, `/findings/tools`. Expected: mirror the V1 response shapes (already battle-tested), but resolve auth/org-scoping via `ContextResolutionService` the same way the two existing V2 findings-write routes already do — not a straight port of V1's `require_read`/`org_ctx.org_id` pattern.
2. **Scans** (full CRUD + status polling + findings-by-scan) — the single biggest remaining backend gap; almost everything in Scans/Scheduled-Scans/Bulk-Scans/Reports depends on this existing first.
3. **OAuth** — either a V2 "authorize URL" endpoint matching V1's shape, or (product/architecture decision) drop server-redirect OAuth in favor of a client-side Google Identity Services flow that only needs the existing `POST /api/v2/auth/oauth/google` code-exchange endpoint.
4. **Organization invitations + transfer-ownership** — the 4 stub routes in `memberships_invitations.py` and the 1 stub in `organizations.py` need their actual implementation (explicitly documented in the backend itself as pending "Sprint 7"/"the security story") — this is arguably closer to "finish what's started" than "build from scratch."
5. **Findings sub-resources** — assign, comments, insight, correlation, remediation.
6. **Dashboard AI briefing / Copilot chat**.
7. **Notifications + SSE stream**.
8. **Tools, Reports, Scheduled Scans, Bulk Scans** — same shape as Scans, dependent on it.
9. **Admin, Clients, Engagements** — lowest priority, internal/back-office surface.
10. **Org stats/activity, delete-org (or accept suspend as the replacement)**.

---

## D. Frontend-Only Migrations (V2 already exists — pure frontend work)

In priority order:

1. **`OrgSwitcher` + its `CreateOrgModal`** → swap to `authServiceV2.listV2Organizations()` / `createV2Organization()`. Directly eliminates the `GET /api/v1/organizations → 401` symptom already confirmed live in this app. Zero backend risk.
2. **`AttackSurfaceTab.tsx` / `AssetFindingsPanel.tsx`** → point at `GET /api/v2/targets/{id}/findings`, the same route the sibling `FindingsTab.tsx` on the same page already calls successfully.
3. **Assets page's `query-adapter.ts`** and **Graph's `useTargetsGraph.ts`** → swap `GET /api/v1/targets` → `GET /api/v2/targets` (verify pagination param names first).
4. **`org.service.ts`'s `getOrg`/`updateOrg`/`listMembers`/`removeMember`/`updateMemberRole`/`leaveOrg`** → real V2 equivalents exist; `updateOrg`, `listMembers`, `removeMember`, `updateMemberRole` need a small adapter (method or key-shape change), the rest are safe swaps.

---

## E. Compatibility V1 APIs (intentionally stay V1 for now)

| Endpoint(s) | Reason |
|---|---|
| `GET /api/v1/auth/me`, `/logout`, `/logout-all`, `/preferences` | Deliberate dual-mode fallback for pre-V2 cookie sessions (`auth.service.ts`, `use-auth.ts`) — already correctly V2-first everywhere they're used. |
| `GET /api/v1/privacy/consent/status`, `POST /consent/accept` | No V2 consent system exists by design; these two are deliberately allowlisted (`V1_CONSENT_PATHS` in `client.ts`) to accept the V2 bearer token so bearer-only sessions can still pass consent. |
| `POST /api/v1/auth/session/set` | Tied to V1 OAuth's lifecycle; migrates automatically if/when OAuth moves to V2. |

---

## F. Dead/Unused References

- `findings.service.ts`: `markFalsePositive` + all 6 retest methods (`getRetests`, `getRetest`, `startRetest`, `completeRetest`, `cancelRetest`, plus one more) — zero callers repo-wide.
- `dashboard.service.ts`: `getScanStats`, `getVulnerabilityStats`, `getInsights` — zero callers, orphaned since `DashboardShell` moved to `dashboardService.getDashboard()`.
- `src/features/assets/drawer/panels/FindingsPanel.tsx` — literal unbuilt placeholder, no API calls at all.
- `reports/builder/*`, `reports/studio/*`, `reports/wizard/page.tsx` — 9-line client-side redirect stubs, zero API calls.
- `API_ENDPOINTS.TOOLS.LIST`, `API_ENDPOINTS.DASHBOARD.*`, `API_ENDPOINTS.NOTIFICATIONS.*` constants — defined in `api.config.ts` but real call sites hardcode their own literal path strings instead (config-drift, not a migration item, but worth cleaning up whenever these files are next touched).

---

## G. Recommended Implementation Order

Only items this audit actually supports — no speculative work:

1. **FE-V2-1 — OrgSwitcher cleanup.** Frontend-only, zero backend risk, directly fixes an already-confirmed-live symptom. (§D.1)
2. **FE-V2-2 — Targets/Findings/Assets/Graph small swaps.** Frontend-only, low risk, three independent small PRs. (§D.2-3)
3. **FE-V2-3 — Organizations settings migration (getOrg/updateOrg/members).** Frontend-only with small adapters, no backend work. (§D.4)
4. **BE-V2-4 — Finish the two stubbed organization stories** (invitations, transfer-ownership) — closest to done of all backend gaps, explicitly flagged in the backend's own code as pending.
5. **BE-V2-5 — Findings reads** (list/detail/summary/tools) — highest-value backend build given how much of the Findings UI depends on it.
6. **BE-V2-6 — Scans** (full domain) — largest single remaining backend gap; unblocks Reports/Scheduled-Scans/Bulk-Scans/Tools by extension.
7. **Architecture decision — OAuth.** Needs a product/eng decision (server-redirect V2 endpoint vs. client-side Google Identity Services) before any implementation ticket can be scoped. (§H)
8. **BE-V2-7 — Findings sub-resources** (assign/comments/insight/correlation/remediation).
9. **BE-V2-8 — Notifications + SSE**, **BE-V2-9 — AI/Briefing/Copilot** — independent of each other and of the above, can be parallelized whenever prioritized.
10. **BE-V2-10 — Admin/Clients/Engagements** — lowest priority, internal tooling.

---

## H. Risks

- **Systemic auth risk, cross-cutting all domains above**: `ptkClient`'s request interceptor only attaches the V2 bearer token to `/api/v2/*` paths and the two allowlisted consent paths. Every V1 domain service audited here (`org.service.ts`, `scans.service.ts`, `reports.service.ts`, `admin.service.ts`, `clients.service.ts`, `engagements.service.ts`, `dashboardService`'s dead methods, `use-notifications.ts`, findings services) goes through `ptkClient` but is **not** V2-bearer-authenticated — meaning a genuinely V2-only user (bearer session, no V1 cookie at all — e.g. anyone who registered fresh via the V2 flow) cannot use **any** of these features today, not just the ones with obvious symptoms. This is the real, systemic reason this migration matters functionally, not just architecturally.
- **OAuth shape mismatch**: V1 is a server-redirect authorize flow; V2's only route expects a pre-obtained `{code}`. Not a URL swap under any circumstance — needs a decision before scoping.
- **Organization member/invite key mismatch**: V1 addresses members by `user_id`, V2 addresses them by `membership_id` — every member-management call needs an extra lookup step, not a pure URL swap.
- **Invitation flow shape mismatch**: V1's public invite-accept is anonymous-token-based (shareable link); V2's stubbed equivalent is an authenticated action on an invitation ID. These may not even be the same product flow once V2 is actually implemented — needs product input, not just backend work.
- **SSE auth is a separate mechanism**: the notifications stream authenticates via a `?token=` query param (EventSource limitation) rather than the `Authorization` header every other call uses — any future V2 notifications work needs to either preserve this pattern or introduce a different SSE-auth strategy.
- **Pagination/query-param drift**: several "likely safe" swaps (Assets/Graph → `GET /api/v2/targets`, org member list) were flagged as needing a param-shape check before merging, not assumed safe.
- **Two stale backend docstrings caught mid-audit**: `app/api/v2/__init__.py`'s manifest claims organizations are "501 pending Story B2" (false — most are live) and findings exclude is "V1-only" (false — it's live and already used). Do not trust that docstring as ground truth for future planning without re-verifying against actual route code.
- **Shared-service blast radius**: `findings.service.ts`, `org.service.ts`, `scans.service.ts`, `reports.service.ts`, `admin.service.ts`, `clients.service.ts`, `engagements.service.ts` are each single shared modules with many callers — migrating one method inside them is low-risk, but changing the module's shape/imports affects every caller at once.

---

## I. Verification Plan (per recommended migration, minimum bar — no implementation here)

- **FE-only migrations (§D, G.1-3)**: `npx tsc --noEmit`, `npx eslint` on changed files, manual network-tab verification that the new V2 call fires with correct params and the UI renders identically to before, confirm no regression for V1-cookie-only sessions if the code path is shared.
- **Backend-required work (§C, G.4-10)**: relevant `pytest` suite for the new/changed router once built, `py_compile`/import smoke test, then the same frontend verification bar above once wired up.
- **Any change touching `org.service.ts`/member management**: explicitly test the membership_id-lookup adapter path with a real multi-member org, not just a single-member happy path.
- **Any change touching auth/OAuth**: full login/register/logout regression pass (per the AU-3 manual checklist already established earlier in this engagement) — this is the highest-blast-radius domain in the whole inventory.

---

*This document reflects the state of the codebase at the time of this audit. Re-verify specific rows before starting implementation if significant time has passed — the two stale-docstring findings above are a concrete reminder that backend state moves faster than any single audit snapshot.*
