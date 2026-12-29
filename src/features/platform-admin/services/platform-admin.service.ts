// Path: src/features/platform-admin/services/platform-admin.service.ts
// Authoritative Backend V2 Platform Admin API Service (FE-V2-PLATFORM-ADMIN-2)

import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { getAdapter, type AxiosRequestConfig } from 'axios';
import type {
  PlatformOverview,
  PlatformHealth,
  PlatformUser,
  PlatformUserDetail,
  PlatformUserListParams,
  PlatformUserSession,
  PlatformUserAuthLog,
  PlatformUserLoginHistoryParams,
  PlatformUserRecentScan,
  PlatformUserScansParams,
  UpdatePlatformUserStatusPayload,
  UpdatePlatformRolePayload,
  PlatformOrganization,
  PlatformOrganizationOwner,
  PlatformOrganizationDetail,
  PlatformOrganizationMember,
  PlatformOrganizationLimits,
  PlatformOrgListParams,
  UpdateOrganizationStatusPayload,
  UpdateOrganizationPlanPayload,
  UpdateOrganizationQuotasPayload,
  TransferOrganizationOwnershipPayload,
  ArchiveOrganizationPayload,
  RestoreOrganizationPayload,
  AddOrganizationMemberPayload,
  UpdateOrganizationMemberRolePayload,
  PlatformToolConfig,
  UpdateToolConfigPayload,
  PlatformPlan,
  CreatePlanPayload,
  UpdatePlanPayload,
  UpdatePlanEntitlementsPayload,
  PlatformAuditLog,
  PlatformAuditLogListParams,
  PaginatedResult,
} from '../types';

export * from '../types';

/**
 * Normalizes standard V2 ApiResponse.paginated envelope:
 * {
 *   success: true,
 *   data: T[],
 *   meta: { pagination: { total, limit, offset, has_more } }
 * }
 */
function normalizePaginated<T>(resData: any, defaultLimit = 50, defaultOffset = 0): PaginatedResult<T> {
  const rawList = resData?.data ?? resData?.items ?? (Array.isArray(resData) ? resData : []);
  const items: T[] = Array.isArray(rawList) ? rawList : [];
  const metaPag = resData?.meta?.pagination;
  const total = metaPag?.total ?? resData?.total ?? items.length;
  const limit = metaPag?.limit ?? resData?.limit ?? defaultLimit;
  const offset = metaPag?.offset ?? resData?.offset ?? defaultOffset;
  const has_more = metaPag?.has_more ?? (offset + items.length < total);

  return {
    items,
    total,
    limit,
    offset,
    has_more,
  };
}

/**
 * Normalizes standard V2 ApiResponse.ok envelope:
 * { success: true, data: T, message?: string }
 */
function normalizeSingle<T>(resData: any): T {
  if (resData && typeof resData === 'object' && 'data' in resData && resData.data !== undefined) {
    return resData.data as T;
  }
  return resData as T;
}

/** Retry-After (delta-seconds or HTTP-date) as whole seconds, clamped to 1s..1h. */
function parseRetryAfter(value: unknown): number | undefined {
  const raw = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  if (!raw) return undefined;
  const seconds = /^\d+$/.test(raw) ? Number(raw) : Math.ceil((Date.parse(raw) - Date.now()) / 1000);
  return Number.isFinite(seconds) ? Math.min(3600, Math.max(1, seconds)) : undefined;
}

/**
 * LLM Observability GET through ptkClient (filters and dates travel only as query params).
 * ptkClient's error normaliser drops response headers, so a 429's Retry-After is captured by a thin
 * adapter wrapper and re-attached to the rejected error as `retryAfter` (seconds).
 */
async function llmRequest<T>(run: (adapter: AxiosRequestConfig['adapter']) => Promise<T>): Promise<T> {
  let retryAfter: number | undefined;
  const send = getAdapter(ptkClient.defaults.adapter);
  const adapter: AxiosRequestConfig['adapter'] = async config => {
    try {
      return await send(config);
    } catch (e) {
      retryAfter = parseRetryAfter((e as { response?: { headers?: Record<string, unknown> } }).response?.headers?.['retry-after']);
      throw e;
    }
  };
  try {
    return await run(adapter);
  } catch (err) {
    if (retryAfter !== undefined && err && typeof err === 'object') (err as { retryAfter?: number }).retryAfter = retryAfter;
    throw err;
  }
}

async function llmGet(url: string, params?: object) {
  return llmRequest(adapter => ptkClient.get(url, { params, adapter }));
}

/** POST with no body (the reveal call); keeps the same Retry-After handling as llmGet. */
async function llmPost(url: string) {
  return llmRequest(adapter => ptkClient.post(url, undefined, { adapter }));
}

export const platformAdminAPI = {
  /**
   * Fetch global platform overview metrics and health summary.
   * GET /api/v2/admin/overview
   */
  async overview(): Promise<PlatformOverview> {
    const res = await ptkClient.get(API.ADMIN_V2.OVERVIEW);
    return normalizeSingle<PlatformOverview>(res.data);
  },

  /**
   * Fetch global subsystem telemetry and health status.
   * GET /api/v2/admin/health
   */
  health: {
    async get(): Promise<PlatformHealth> {
      const res = await ptkClient.get(API.ADMIN_V2.HEALTH);
      return normalizeSingle<PlatformHealth>(res.data);
    },

    /**
     * Inspect Docker container runtime status, runner images, and tool mappings.
     * GET /api/v2/admin/health/runners
     */
    async getRunnersHealth(): Promise<import('../types').PlatformRunnersHealth> {
      const res = await ptkClient.get('/api/v2/admin/health/runners');
      return normalizeSingle<import('../types').PlatformRunnersHealth>(res.data);
    },

    /**
     * Trigger a 1-second ping test inside a specific container runner or tool.
     * POST /api/v2/admin/health/runners/test
     */
    async testRunner(payload: string | { runnerId?: string; toolId?: string }): Promise<import('../types').RunnerTestResult> {
      const body = typeof payload === 'string'
        ? { runner_id: payload }
        : { runner_id: payload.runnerId, tool_id: payload.toolId };
      const res = await ptkClient.post('/api/v2/admin/health/runners/test', body);
      return normalizeSingle<import('../types').RunnerTestResult>(res.data);
    },
  },

  /**
   * Real-Time WebSocket Observability & Diagnostics
   */
  websocket: {
    /**
     * Get live WebSocket statistics and diagnostics.
     * GET /api/v2/admin/websocket/stats
     */
    async getStats(): Promise<import('../types').WebSocketStatsData> {
      const res = await ptkClient.get('/api/v2/admin/websocket/stats');
      return normalizeSingle<import('../types').WebSocketStatsData>(res.data);
    },

    /**
     * Publish a live diagnostic ping to verify end-to-end WebSocket delivery.
     * POST /api/v2/admin/websocket/test-broadcast
     */
    async testBroadcast(payload: { channel?: string; message?: string } = {}): Promise<import('../types').TestBroadcastResponse> {
      const res = await ptkClient.post('/api/v2/admin/websocket/test-broadcast', {
        channel: payload.channel || 'admin:broadcast',
        message: payload.message || 'Admin diagnostic ping',
      });
      return normalizeSingle<import('../types').TestBroadcastResponse>(res.data);
    },

    /**
     * Self-healing recovery: Restart the async Redis pub/sub listener.
     * POST /api/v2/admin/websocket/restart-listener
     */
    async restartListener(): Promise<{ status: string; restarted_at: string }> {
      const res = await ptkClient.post('/api/v2/admin/websocket/restart-listener');
      return normalizeSingle<{ status: string; restarted_at: string }>(res.data);
    },
  },

  /**
   * Platform Users governance endpoints.
   */
  users: {
    /**
     * List all platform registered users with search, status, and role filters.
     * GET /api/v2/admin/users
     */
    async list(params?: PlatformUserListParams): Promise<PaginatedResult<PlatformUser>> {
      const res = await ptkClient.get(API.ADMIN_V2.USERS.LIST, { params });
      return normalizePaginated<PlatformUser>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * Get detailed platform user record with organization memberships.
     * GET /api/v2/admin/users/{id}
     */
    async getById(userId: string): Promise<PlatformUserDetail> {
      const res = await ptkClient.get(API.ADMIN_V2.USERS.GET(userId));
      return normalizeSingle<PlatformUserDetail>(res.data);
    },

    /**
     * Update user account lifecycle status (ACTIVE, SUSPENDED, INACTIVE).
     * PATCH /api/v2/admin/users/{id}/status
     */
    async updateStatus(userId: string, payload: UpdatePlatformUserStatusPayload): Promise<PlatformUser> {
      const res = await ptkClient.patch(API.ADMIN_V2.USERS.UPDATE_STATUS(userId), payload);
      return normalizeSingle<PlatformUser>(res.data);
    },

    /**
     * Grant or revoke central Platform Admin authority.
     * PATCH /api/v2/admin/users/{id}/role
     */
    async updatePlatformRole(userId: string, payload: UpdatePlatformRolePayload): Promise<PlatformUser> {
      const res = await ptkClient.patch(API.ADMIN_V2.USERS.UPDATE_ROLE(userId), payload);
      return normalizeSingle<PlatformUser>(res.data);
    },

    /**
     * List active sessions for a platform user.
     * GET /api/v2/admin/users/{id}/sessions
     */
    async listSessions(userId: string): Promise<PlatformUserSession[]> {
      const res = await ptkClient.get(API.ADMIN_V2.USERS.SESSIONS(userId));
      return normalizeSingle<PlatformUserSession[]>(res.data) ?? [];
    },

    /**
     * Revoke a single active session for a platform user.
     * DELETE /api/v2/admin/users/{id}/sessions/{sessionId}
     */
    async revokeSession(userId: string, sessionId: string): Promise<{ session_id: string; user_id: string }> {
      const res = await ptkClient.delete(API.ADMIN_V2.USERS.REVOKE_SESSION(userId, sessionId));
      return normalizeSingle<{ session_id: string; user_id: string }>(res.data);
    },

    /**
     * Revoke all active sessions for a platform user (sign out from all devices).
     * POST /api/v2/admin/users/{id}/sessions/revoke-all
     */
    async revokeAllSessions(userId: string): Promise<{ revoked_count: number; user_id: string }> {
      const res = await ptkClient.post(API.ADMIN_V2.USERS.REVOKE_ALL_SESSIONS(userId));
      return normalizeSingle<{ revoked_count: number; user_id: string }>(res.data);
    },

    /**
     * List authentication & security audit logs for a platform user.
     * GET /api/v2/admin/users/{id}/login-history
     */
    async loginHistory(userId: string, params?: PlatformUserLoginHistoryParams): Promise<PaginatedResult<PlatformUserAuthLog>> {
      const res = await ptkClient.get(API.ADMIN_V2.USERS.LOGIN_HISTORY(userId), { params });
      return normalizePaginated<PlatformUserAuthLog>(res.data, params?.limit ?? 20, params?.offset ?? 0);
    },

    /**
     * List security scans initiated by a specific platform user.
     * GET /api/v2/admin/users/{id}/scans
     */
    async listScans(userId: string, params?: PlatformUserScansParams): Promise<PaginatedResult<PlatformUserRecentScan>> {
      const res = await ptkClient.get(API.ADMIN_V2.USERS.SCANS(userId), { params });
      return normalizePaginated<PlatformUserRecentScan>(res.data, params?.limit ?? 20, params?.offset ?? 0);
    },
  },

  /**
   * Platform Organizations governance endpoints.
   */
  organizations: {
    /**
     * List platform organizations with plan and status filters.
     * GET /api/v2/admin/orgs
     */
    async list(params?: PlatformOrgListParams): Promise<PaginatedResult<PlatformOrganization>> {
      const res = await ptkClient.get(API.ADMIN_V2.ORGS.LIST, { params });
      return normalizePaginated<PlatformOrganization>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * Get organization detail with member roster and plan info.
     * GET /api/v2/admin/orgs/{id}
     */
    async getById(orgId: string): Promise<PlatformOrganizationDetail> {
      const res = await ptkClient.get(API.ADMIN_V2.ORGS.GET(orgId));
      return normalizeSingle<PlatformOrganizationDetail>(res.data);
    },

    /**
     * Suspend or reactivate organization tenant.
     * PATCH /api/v2/admin/orgs/{id}/status
     */
    async updateStatus(orgId: string, payload: UpdateOrganizationStatusPayload): Promise<PlatformOrganization> {
      const res = await ptkClient.patch(API.ADMIN_V2.ORGS.UPDATE_STATUS(orgId), payload);
      return normalizeSingle<PlatformOrganization>(res.data);
    },

    /**
     * Assign subscription plan tier to organization.
     * PATCH /api/v2/admin/orgs/{id}/plan
     */
    async updatePlan(orgId: string, payload: UpdateOrganizationPlanPayload): Promise<PlatformOrganization> {
      const res = await ptkClient.patch(API.ADMIN_V2.ORGS.UPDATE_PLAN(orgId), payload);
      return normalizeSingle<PlatformOrganization>(res.data);
    },

    /**
     * Configure organization quota overrides for members, targets, and monthly scans.
     * PATCH /api/v2/admin/orgs/{id}/quotas
     */
    async updateQuotas(
      orgId: string,
      payload: UpdateOrganizationQuotasPayload,
    ): Promise<{ organization_id: string; limits: PlatformOrganizationLimits }> {
      const res = await ptkClient.patch(API.ADMIN_V2.ORGS.UPDATE_QUOTAS(orgId), payload);
      return normalizeSingle<{ organization_id: string; limits: PlatformOrganizationLimits }>(res.data);
    },

    /**
     * Atomically transfer organization ownership to an active member.
     * POST /api/v2/admin/orgs/{id}/transfer-ownership
     */
    async transferOwnership(
      orgId: string,
      payload: TransferOrganizationOwnershipPayload,
    ): Promise<{ organization_id: string; previous_owner_id?: string; new_owner_id: string; owner: PlatformOrganizationOwner }> {
      const res = await ptkClient.post(API.ADMIN_V2.ORGS.TRANSFER_OWNERSHIP(orgId), payload);
      return normalizeSingle<{ organization_id: string; previous_owner_id?: string; new_owner_id: string; owner: PlatformOrganizationOwner }>(res.data);
    },

    /**
     * Archive (decommission) an organization.
     * POST /api/v2/admin/orgs/{id}/archive
     */
    async archive(orgId: string, payload: ArchiveOrganizationPayload = {}): Promise<PlatformOrganization> {
      const res = await ptkClient.post(API.ADMIN_V2.ORGS.ARCHIVE(orgId), payload);
      return normalizeSingle<PlatformOrganization>(res.data);
    },

    /**
     * Restore an archived organization back to active tenant status.
     * POST /api/v2/admin/orgs/{id}/restore
     */
    async restore(orgId: string, payload: RestoreOrganizationPayload = {}): Promise<PlatformOrganization> {
      const res = await ptkClient.post(API.ADMIN_V2.ORGS.RESTORE(orgId), payload);
      return normalizeSingle<PlatformOrganization>(res.data);
    },

    /**
     * Add user as member to an organization.
     * POST /api/v2/admin/orgs/{id}/members
     */
    async addMember(orgId: string, payload: AddOrganizationMemberPayload): Promise<PlatformOrganizationMember> {
      const res = await ptkClient.post(API.ADMIN_V2.ORGS.ADD_MEMBER(orgId), payload);
      return normalizeSingle<PlatformOrganizationMember>(res.data);
    },

    /**
     * Update member role in organization with last-owner protection.
     * PATCH /api/v2/admin/orgs/{id}/members/{user_id}
     */
    async updateMemberRole(
      orgId: string,
      userId: string,
      payload: UpdateOrganizationMemberRolePayload,
    ): Promise<PlatformOrganizationMember> {
      const res = await ptkClient.patch(API.ADMIN_V2.ORGS.UPDATE_MEMBER(orgId, userId), payload);
      return normalizeSingle<PlatformOrganizationMember>(res.data);
    },

    /**
     * Remove member from organization with last-owner protection.
     * DELETE /api/v2/admin/orgs/{id}/members/{user_id}
     */
    async removeMember(orgId: string, userId: string): Promise<{ success: boolean }> {
      const res = await ptkClient.delete(API.ADMIN_V2.ORGS.REMOVE_MEMBER(orgId, userId));
      return normalizeSingle<{ success: boolean }>(res.data);
    },
  },

  /**
   * Platform Security Scanner Fleet governance.
   */
  tools: {
    /**
     * List all registered security scanner tools and execution configurations.
     * GET /api/v2/admin/tools
     */
    async list(): Promise<PlatformToolConfig[]> {
      const res = await ptkClient.get(API.ADMIN_V2.TOOLS.LIST);
      const raw = normalizeSingle<any>(res.data);
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.tools)) return raw.tools;
      if (raw && Array.isArray(raw.items)) return raw.items;
      return [];
    },

    /**
     * Update scanner enablement, maintenance mode, or runtime limits.
     * PATCH /api/v2/admin/tools/{tool_id}
     */
    async update(toolId: string, payload: UpdateToolConfigPayload): Promise<PlatformToolConfig> {
      const res = await ptkClient.patch(API.ADMIN_V2.TOOLS.UPDATE(toolId), payload);
      return normalizeSingle<PlatformToolConfig>(res.data);
    },
  },

  /**
   * Platform Plans & Feature Entitlements governance.
   */
  plans: {
    /**
     * List all subscription plan tiers and feature entitlements.
     * GET /api/v2/admin/plans
     */
    async list(): Promise<PlatformPlan[]> {
      const res = await ptkClient.get(API.ADMIN_V2.PLANS.LIST);
      const raw = normalizeSingle<any>(res.data);
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.plans)) return raw.plans;
      if (raw && Array.isArray(raw.items)) return raw.items;
      return [];
    },

    /**
     * Create a new subscription plan tier.
     * POST /api/v2/admin/plans
     */
    async create(payload: CreatePlanPayload): Promise<PlatformPlan> {
      const res = await ptkClient.post(API.ADMIN_V2.PLANS.CREATE, payload);
      return normalizeSingle<PlatformPlan>(res.data);
    },

    /**
     * Update plan metadata, pricing tier, or seat quotas.
     * PATCH /api/v2/admin/plans/{id}
     */
    async update(planId: string, payload: UpdatePlanPayload): Promise<PlatformPlan> {
      const res = await ptkClient.patch(API.ADMIN_V2.PLANS.UPDATE(planId), payload);
      return normalizeSingle<PlatformPlan>(res.data);
    },

    /**
     * Activate or deactivate a subscription plan.
     * PATCH /api/v2/admin/plans/{id}/status
     */
    async updateStatus(
      planId: string,
      payload: import('../types').UpdatePlanStatusPayload,
    ): Promise<PlatformPlan> {
      const res = await ptkClient.patch(API.ADMIN_V2.PLANS.UPDATE_STATUS(planId), payload);
      return normalizeSingle<PlatformPlan>(res.data);
    },

    /**
     * Reconcile feature entitlements for a subscription plan tier.
     * PUT /api/v2/admin/plans/{id}/entitlements
     */
    async updateEntitlements(planId: string, payload: UpdatePlanEntitlementsPayload): Promise<PlatformPlan> {
      const res = await ptkClient.put(API.ADMIN_V2.PLANS.UPDATE_ENTITLEMENTS(planId), payload);
      return normalizeSingle<PlatformPlan>(res.data);
    },

    /**
     * Delete a subscription plan tier.
     * DELETE /api/v2/admin/plans/{id}
     */
    async delete(planId: string): Promise<{ deleted_plan_id: string; migrated_to_plan_id: string; organizations_migrated: number }> {
      const res = await ptkClient.delete(API.ADMIN_V2.PLANS.DELETE(planId));
      return normalizeSingle(res.data);
    },
  },

  /**
   * Centralized Platform Audit Logging stream (immutable).
   */
  auditLogs: {
    /**
     * List platform audit log events with actor, category, severity, and date filters.
     * GET /api/v2/admin/audit-logs
     */
    async list(params?: PlatformAuditLogListParams): Promise<PaginatedResult<PlatformAuditLog>> {
      const res = await ptkClient.get(API.ADMIN_V2.AUDIT_LOGS.LIST, { params });
      return normalizePaginated<PlatformAuditLog>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * Get authoritative database-wide audit statistics.
     * GET /api/v2/admin/audit-logs/stats
     */
    async stats(): Promise<import('../types').PlatformAuditLogStats> {
      const res = await ptkClient.get(API.ADMIN_V2.AUDIT_LOGS.STATS);
      return res.data?.data;
    },

    /**
     * Trigger server-side streaming export in CSV or JSON.
     * GET /api/v2/admin/audit-logs/export
     */
    async export(params?: PlatformAuditLogListParams & { format?: 'csv' | 'json' }): Promise<Blob> {
      const res = await ptkClient.get(API.ADMIN_V2.AUDIT_LOGS.EXPORT, {
        params,
        responseType: 'blob',
      });
      return res.data;
    },
  },

  /**
   * System Logs & Operational Diagnostics Console.
   */
  systemLogs: {
    /**
     * Tail and filter operational server logs.
     * GET /api/v2/admin/system-logs
     */
    async list(params?: import('../types').PlatformSystemLogParams): Promise<import('../types').PlatformSystemLogResponse> {
      const res = await ptkClient.get(API.ADMIN_V2.SYSTEM_LOGS.LIST, { params });
      return res.data?.data;
    },

    /**
     * Download the raw system log file.
     * GET /api/v2/admin/system-logs/download
     */
    async download(): Promise<Blob> {
      const res = await ptkClient.get(API.ADMIN_V2.SYSTEM_LOGS.DOWNLOAD, { responseType: 'blob' });
      return res.data;
    },

    /**
     * Get registered logger levels.
     * GET /api/v2/admin/system-logs/levels
     */
    async getLevels(): Promise<import('../types').LoggerLevelItem[]> {
      const res = await ptkClient.get(API.ADMIN_V2.SYSTEM_LOGS.LEVELS);
      return res.data?.data?.loggers || [];
    },

    /**
     * Dynamically update a logger level at runtime.
     * POST /api/v2/admin/system-logs/levels
     */
    async setLevel(logger_name: string, level: string): Promise<Record<string, unknown>> {
      const res = await ptkClient.post(API.ADMIN_V2.SYSTEM_LOGS.LEVELS, { logger_name, level });
      return res.data?.data;
    },
  },

  /**
   * Cluster-wide Scans governance (FE-V2-ADMIN-PARITY-1).
   */
  scans: {
    /**
     * List cluster-wide scans with status, org, user, and search filters.
     * GET /api/v2/admin/scans
     */
    async list(params?: import('../types').PlatformScanListParams): Promise<PaginatedResult<import('../types').PlatformScanItem>> {
      const res = await ptkClient.get(API.ADMIN_V2.SCANS.LIST, { params });
      return normalizePaginated<import('../types').PlatformScanItem>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },
  },

  /**
   * Scheduled Scan Fleet oversight & emergency control (FE-V2-ADMIN-PARITY-1).
   */
  scheduledScans: {
    /**
     * List scheduled recurring scans across all tenants.
     * GET /api/v2/admin/scheduled-scans
     */
    async list(
      params?: import('../types').PlatformScheduledScanListParams,
    ): Promise<PaginatedResult<import('../types').PlatformScheduledScanItem>> {
      const res = await ptkClient.get(API.ADMIN_V2.SCHEDULED_SCANS.LIST, { params });
      return normalizePaginated<import('../types').PlatformScheduledScanItem>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * Get fleet statistics and telemetry.
     * GET /api/v2/admin/scheduled-scans/stats
     */
    async getStats(): Promise<import('../types').PlatformScheduledScanStats> {
      const res = await ptkClient.get(API.ADMIN_V2.SCHEDULED_SCANS.STATS);
      return normalizeSingle<import('../types').PlatformScheduledScanStats>(res.data);
    },

    /**
     * Get scheduler SLA, 24-hour fleet capacity timeline, and failure analytics.
     * GET /api/v2/admin/scheduled-scans/analytics
     */
    async getAnalytics(
      window_hours = 24,
      sla_target_seconds = 60,
    ): Promise<import('../types').SchedulerAnalyticsResponse> {
      const res = await ptkClient.get(API.ADMIN_V2.SCHEDULED_SCANS.ANALYTICS, {
        params: { window_hours, sla_target_seconds },
      });
      return normalizeSingle<import('../types').SchedulerAnalyticsResponse>(res.data);
    },

    /**
     * Get comprehensive detail for a single scheduled scan.
     * GET /api/v2/admin/scheduled-scans/{id}
     */
    async getById(id: string): Promise<import('../types').PlatformScheduledScanItem> {
      const res = await ptkClient.get(API.ADMIN_V2.SCHEDULED_SCANS.GET(id));
      return normalizeSingle<import('../types').PlatformScheduledScanItem>(res.data);
    },

    /**
     * Emergency pause/resume of a scheduled scan.
     * PATCH /api/v2/admin/scheduled-scans/{id}/status
     */
    async updateStatus(
      id: string,
      payload: import('../types').UpdateScheduledScanStatusPayload,
    ): Promise<import('../types').PlatformScheduledScanItem> {
      const res = await ptkClient.patch(API.ADMIN_V2.SCHEDULED_SCANS.UPDATE_STATUS(id), payload);
      return normalizeSingle<import('../types').PlatformScheduledScanItem>(res.data);
    },

    /**
     * Admin on-demand trigger ("Run Now").
     * POST /api/v2/admin/scheduled-scans/{id}/run-now
     */
    async runNow(id: string): Promise<{ scan_id: string }> {
      const res = await ptkClient.post(API.ADMIN_V2.SCHEDULED_SCANS.RUN_NOW(id));
      return normalizeSingle<{ scan_id: string }>(res.data);
    },

    /**
     * Admin delete scheduled scan.
     * DELETE /api/v2/admin/scheduled-scans/{id}
     */
    async delete(id: string): Promise<{ id: string; deleted: boolean }> {
      const res = await ptkClient.delete(API.ADMIN_V2.SCHEDULED_SCANS.DELETE(id));
      return normalizeSingle<{ id: string; deleted: boolean }>(res.data);
    },

    /**
     * Fetch cross-tenant execution history for a scheduled scan.
     * GET /api/v2/admin/scheduled-scans/{id}/history
     */
    async getHistory(
      id: string,
      limit = 20,
      offset = 0,
    ): Promise<PaginatedResult<import('../types').PlatformScheduledScanHistoryItem>> {
      const res = await ptkClient.get(API.ADMIN_V2.SCHEDULED_SCANS.HISTORY(id), {
        params: { limit, offset },
      });
      return normalizePaginated<import('../types').PlatformScheduledScanHistoryItem>(res.data, limit, offset);
    },

    /**
     * Force immediate Celery Beat dispatch cycle.
     * POST /api/v2/admin/scheduled-scans/force-dispatch
     */
    async forceDispatch(): Promise<import('../types').MaintenanceTaskResult> {
      const res = await ptkClient.post(API.ADMIN_V2.SCHEDULED_SCANS.FORCE_DISPATCH);
      return normalizeSingle<import('../types').MaintenanceTaskResult>(res.data);
    },

    /**
     * Clear stale Redis execution locks.
     * POST /api/v2/admin/scheduled-scans/clear-locks
     */
    async clearLocks(): Promise<import('../types').ClearLocksResult> {
      const res = await ptkClient.post(API.ADMIN_V2.SCHEDULED_SCANS.CLEAR_LOCKS);
      return normalizeSingle<import('../types').ClearLocksResult>(res.data);
    },

    /**
     * Fast-forward all overdue schedules strictly into future recurrence.
     * POST /api/v2/admin/scheduled-scans/fast-forward-overdue
     */
    async fastForwardOverdue(): Promise<import('../types').FastForwardOverdueResult> {
      const res = await ptkClient.post(API.ADMIN_V2.SCHEDULED_SCANS.FAST_FORWARD_OVERDUE);
      return normalizeSingle<import('../types').FastForwardOverdueResult>(res.data);
    },

    /**
     * Trigger stale scan reaper maintenance task.
     * POST /api/v2/admin/scheduled-scans/reap-stale
     */
    async reapStale(): Promise<import('../types').MaintenanceTaskResult> {
      const res = await ptkClient.post(API.ADMIN_V2.SCHEDULED_SCANS.REAP_STALE);
      return normalizeSingle<import('../types').MaintenanceTaskResult>(res.data);
    },

    /**
     * Get live dynamic runtime scheduler configuration.
     * GET /api/v2/admin/scheduled-scans/config
     */
    async getConfig(): Promise<import('../types').SchedulerRuntimeConfig> {
      const res = await ptkClient.get(API.ADMIN_V2.SCHEDULED_SCANS.CONFIG);
      return normalizeSingle<import('../types').SchedulerRuntimeConfig>(res.data);
    },

    /**
     * Update dynamic runtime scheduler configuration.
     * PUT /api/v2/admin/scheduled-scans/config
     */
    async updateConfig(
      payload: Partial<import('../types').SchedulerRuntimeConfig>,
    ): Promise<import('../types').SchedulerRuntimeConfig> {
      const res = await ptkClient.put(API.ADMIN_V2.SCHEDULED_SCANS.CONFIG, payload);
      return normalizeSingle<import('../types').SchedulerRuntimeConfig>(res.data);
    },

    /**
     * Reset dynamic scheduler configuration to factory defaults.
     * POST /api/v2/admin/scheduled-scans/config/reset
     */
    async resetConfig(): Promise<import('../types').SchedulerRuntimeConfig> {
      const res = await ptkClient.post(API.ADMIN_V2.SCHEDULED_SCANS.RESET_CONFIG);
      return normalizeSingle<import('../types').SchedulerRuntimeConfig>(res.data);
    },

    /**
     * Fast toggle for cluster-wide emergency dispatch pause.
     * POST /api/v2/admin/scheduled-scans/emergency-pause
     */
    async toggleEmergencyPause(
      paused: boolean,
      reason?: string,
    ): Promise<import('../types').SchedulerRuntimeConfig> {
      const res = await ptkClient.post(API.ADMIN_V2.SCHEDULED_SCANS.EMERGENCY_PAUSE, {
        paused,
        reason,
      });
      return normalizeSingle<import('../types').SchedulerRuntimeConfig>(res.data);
    },
  },

  /**
   * Severity Rules & Normalization Engine governance (FE-V2-ADMIN-PARITY-1).
   */
  severityRules: {
    /**
     * List severity rules in deterministic priority order.
     * GET /api/v2/admin/severity-rules
     */
    async list(
      params?: import('../types').PlatformSeverityRuleListParams,
    ): Promise<PaginatedResult<import('../types').PlatformSeverityRule>> {
      const res = await ptkClient.get(API.ADMIN_V2.SEVERITY_RULES.LIST, { params });
      return normalizePaginated<import('../types').PlatformSeverityRule>(res.data, params?.limit ?? 100, params?.offset ?? 0);
    },

    /**
     * Create a new finding severity override rule.
     * POST /api/v2/admin/severity-rules
     */
    async create(payload: import('../types').CreateSeverityRulePayload): Promise<import('../types').PlatformSeverityRule> {
      const res = await ptkClient.post(API.ADMIN_V2.SEVERITY_RULES.CREATE, payload);
      return normalizeSingle<import('../types').PlatformSeverityRule>(res.data);
    },

    /**
     * Update an existing severity rule.
     * PATCH /api/v2/admin/severity-rules/{rule_id}
     */
    async update(
      ruleId: string,
      payload: import('../types').UpdateSeverityRulePayload,
    ): Promise<import('../types').PlatformSeverityRule> {
      const res = await ptkClient.patch(API.ADMIN_V2.SEVERITY_RULES.UPDATE(ruleId), payload);
      return normalizeSingle<import('../types').PlatformSeverityRule>(res.data);
    },

    /**
     * Delete a severity rule.
     * DELETE /api/v2/admin/severity-rules/{rule_id}
     */
    async delete(ruleId: string): Promise<{ id: string; deleted: boolean }> {
      const res = await ptkClient.delete(API.ADMIN_V2.SEVERITY_RULES.DELETE(ruleId));
      return normalizeSingle<{ id: string; deleted: boolean }>(res.data);
    },

    /**
     * Re-evaluate and apply active severity rules to all findings in a specific scan.
     * POST /api/v2/admin/severity-rules/apply/{scan_id}
     */
    async applyToScan(scanId: string): Promise<import('../types').ApplySeverityRulesResult> {
      const res = await ptkClient.post(API.ADMIN_V2.SEVERITY_RULES.APPLY(scanId));
      return normalizeSingle<import('../types').ApplySeverityRulesResult>(res.data);
    },
  },

  /**
   * DPDP & Privacy / Data Subject Requests governance (FE-V2-ADMIN-PARITY-1).
   */
  privacy: {
    /**
     * List platform privacy requests with SLA calculations.
     * GET /api/v2/admin/privacy/requests
     */
    async list(
      params?: import('../types').PlatformPrivacyRequestListParams,
    ): Promise<PaginatedResult<import('../types').PlatformPrivacyRequestItem>> {
      const res = await ptkClient.get(API.ADMIN_V2.PRIVACY.LIST, { params });
      return normalizePaginated<import('../types').PlatformPrivacyRequestItem>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * Inspect specific privacy request detail.
     * GET /api/v2/admin/privacy/requests/{id}
     */
    async getById(id: string): Promise<import('../types').PlatformPrivacyRequestItem> {
      const res = await ptkClient.get(API.ADMIN_V2.PRIVACY.GET(id));
      return normalizeSingle<import('../types').PlatformPrivacyRequestItem>(res.data);
    },

    /**
     * Update privacy request status or admin notes.
     * PATCH /api/v2/admin/privacy/requests/{id}
     */
    async update(
      id: string,
      payload: import('../types').UpdatePrivacyRequestPayload,
    ): Promise<import('../types').PlatformPrivacyRequestItem> {
      const res = await ptkClient.patch(API.ADMIN_V2.PRIVACY.UPDATE(id), payload);
      return normalizeSingle<import('../types').PlatformPrivacyRequestItem>(res.data);
    },

    /**
     * Trigger immediate administrative data erasure or export processing.
     * POST /api/v2/admin/privacy/requests/{id}/process
     */
    async process(id: string): Promise<import('../types').PlatformPrivacyRequestItem> {
      const res = await ptkClient.post(API.ADMIN_V2.PRIVACY.PROCESS(id));
      return normalizeSingle<import('../types').PlatformPrivacyRequestItem>(res.data);
    },

    /**
     * Platform-wide consent telemetry and request queue counts.
     * GET /api/v2/admin/privacy/stats
     */
    async stats(): Promise<import('../types').PlatformPrivacyStats> {
      const res = await ptkClient.get(API.ADMIN_V2.PRIVACY.STATS);
      return normalizeSingle<import('../types').PlatformPrivacyStats>(res.data);
    },
  },

  /**
   * Platform Billing & Subscription Revenue telemetry and transactions (FE-V2-PLATFORM-ADMIN-BILLING).
   */
  billing: {
    /**
     * Get platform revenue metrics, MRR, and subscriber counts.
     * GET /api/v2/admin/billing/metrics
     */
    async getMetrics(): Promise<import('../types').PlatformBillingMetrics> {
      const res = await ptkClient.get(API.ADMIN_V2.BILLING.METRICS);
      return normalizeSingle<import('../types').PlatformBillingMetrics>(res.data);
    },

    /**
     * List all billing payments and subscriptions across all tenants.
     * GET /api/v2/admin/billing/transactions
     */
    async listTransactions(
      params?: import('../types').PlatformBillingTransactionListParams,
    ): Promise<PaginatedResult<import('../types').PlatformBillingTransaction>> {
      const res = await ptkClient.get(API.ADMIN_V2.BILLING.TRANSACTIONS, { params });
      return normalizePaginated<import('../types').PlatformBillingTransaction>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * List immutable billing & subscription lifecycle audit logs.
     * GET /api/v2/admin/billing/logs
     */
    async listLogs(
      params?: { limit?: number; offset?: number; search?: string; action?: string; sort?: string },
    ): Promise<PaginatedResult<import('../types').PlatformBillingLog>> {
      const res = await ptkClient.get(API.ADMIN_V2.BILLING.LOGS, { params });
      return normalizePaginated<import('../types').PlatformBillingLog>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },
  },

  /**
   * Platform Announcements & Broadcast governance.
   */
  announcements: {
    /**
     * List all platform announcements with pagination and status filters.
     * GET /api/v2/admin/announcements
     */
    async list(params?: import('../types').PlatformAnnouncementListParams): Promise<PaginatedResult<import('../types').PlatformAnnouncement>> {
      const res = await ptkClient.get(API.ADMIN_V2.ANNOUNCEMENTS.LIST, { params });
      return normalizePaginated<import('../types').PlatformAnnouncement>(res.data, params?.limit ?? 20, params?.offset ?? 0);
    },

    /**
     * Get single announcement detail and telemetry.
     * GET /api/v2/admin/announcements/{id}
     */
    async getById(id: string): Promise<import('../types').PlatformAnnouncement> {
      const res = await ptkClient.get(API.ADMIN_V2.ANNOUNCEMENTS.GET(id));
      return normalizeSingle<import('../types').PlatformAnnouncement>(res.data);
    },

    /**
     * Create and queue a new broadcast announcement.
     * POST /api/v2/admin/announcements
     */
    async create(payload: import('../types').CreateAnnouncementPayload): Promise<import('../types').PlatformAnnouncement> {
      const res = await ptkClient.post(API.ADMIN_V2.ANNOUNCEMENTS.CREATE, payload);
      return normalizeSingle<import('../types').PlatformAnnouncement>(res.data);
    },

    /**
     * Generate real-time live HTML email & in-app preview without sending.
     * POST /api/v2/admin/announcements/preview
     */
    async preview(payload: import('../types').AnnouncementPreviewPayload): Promise<import('../types').AnnouncementPreviewResult> {
      const res = await ptkClient.post(API.ADMIN_V2.ANNOUNCEMENTS.PREVIEW, payload);
      return normalizeSingle<import('../types').AnnouncementPreviewResult>(res.data);
    },

    /**
     * Calculate target recipient count for confirmation modal.
     * GET /api/v2/admin/announcements/recipients-summary
     */
    async getRecipientsSummary(
      targetType: string,
      userIds?: string[],
      externalEmails?: string[],
    ): Promise<import('../types').RecipientsSummaryResult> {
      const params: Record<string, string> = { target_type: targetType };
      if (userIds && userIds.length > 0) {
        params.target_user_ids = userIds.join(',');
      }
      if (externalEmails && externalEmails.length > 0) {
        params.external_emails = externalEmails.join(',');
      }
      const res = await ptkClient.get(API.ADMIN_V2.ANNOUNCEMENTS.RECIPIENTS_SUMMARY, { params });
      return normalizeSingle<import('../types').RecipientsSummaryResult>(res.data);
    },

    async sendTest(
      payload: import('../types').SendTestAnnouncementPayload,
    ): Promise<{ sent_to: string; subject: string }> {
      const res = await ptkClient.post('/api/v2/admin/announcements/send-test', payload);
      return normalizeSingle<{ sent_to: string; subject: string }>(res.data);
    },

    async getPromoTemplates(): Promise<import('../types').PromoTemplateSummary[]> {
      const res = await ptkClient.get('/api/v2/admin/announcements/promo-templates');
      const data = res.data?.data ?? res.data;
      return Array.isArray(data) ? data : [];
    },

    /**
     * Delete an announcement record from broadcast history.
     * DELETE /api/v2/admin/announcements/{id}
     */
    async delete(id: string): Promise<{ announcement_id: string; deleted: boolean }> {
      const res = await ptkClient.delete(API.ADMIN_V2.ANNOUNCEMENTS.DELETE(id));
      return normalizeSingle<{ announcement_id: string; deleted: boolean }>(res.data);
    },
  },

  inquiries: {
    async list(params?: import('../types').PlatformInquiryListParams): Promise<{
      items: import('../types').PlatformContactInquiry[];
      total: number;
      limit: number;
      offset: number;
      has_more: boolean;
      kpis: import('../types').PlatformInquiryKPIs;
    }> {
      const res = await ptkClient.get(API.ADMIN_V2.INQUIRIES.LIST, { params });
      const raw = res.data;
      const pag = normalizePaginated<import('../types').PlatformContactInquiry>(raw, params?.limit ?? 25, params?.offset ?? 0);
      const kpis = raw?.meta?.kpis ?? raw?.kpis ?? {
        total: pag.total,
        new: pag.items.filter((i) => i.status === 'NEW').length,
        in_review: pag.items.filter((i) => i.status === 'IN_REVIEW').length,
        contacted: pag.items.filter((i) => i.status === 'CONTACTED').length,
        closed: pag.items.filter((i) => i.status === 'CLOSED').length,
      };

      return {
        ...pag,
        kpis,
      };
    },

    async get(id: string): Promise<import('../types').PlatformContactInquiry> {
      const res = await ptkClient.get(API.ADMIN_V2.INQUIRIES.GET(id));
      return normalizeSingle<import('../types').PlatformContactInquiry>(res.data);
    },

    async update(
      id: string,
      payload: import('../types').UpdatePlatformInquiryPayload
    ): Promise<import('../types').PlatformContactInquiry> {
      const res = await ptkClient.patch(API.ADMIN_V2.INQUIRIES.UPDATE(id), payload);
      return normalizeSingle<import('../types').PlatformContactInquiry>(res.data);
    },

    async delete(id: string): Promise<{ id: string }> {
      const res = await ptkClient.delete(API.ADMIN_V2.INQUIRIES.DELETE(id));
      return normalizeSingle<{ id: string }>(res.data);
    },
  },

  firmware: {
    async getOverview(): Promise<import('../types').PlatformFirmwareOverview> {
      const res = await ptkClient.get(API.ADMIN_V2.FIRMWARE.OVERVIEW);
      return normalizeSingle<import('../types').PlatformFirmwareOverview>(res.data);
    },

    async getAudits(
      params: import('../types').PlatformFirmwareAuditListParams = {}
    ): Promise<PaginatedResult<import('../types').PlatformFirmwareAuditItem>> {
      const res = await ptkClient.get(API.ADMIN_V2.FIRMWARE.AUDITS, { params });
      return normalizePaginated<import('../types').PlatformFirmwareAuditItem>(
        res.data,
        params.limit || 50,
        params.offset || 0
      );
    },

    async getAuditDetail(id: string): Promise<any> {
      const res = await ptkClient.get(API.ADMIN_V2.FIRMWARE.AUDIT_DETAIL(id));
      return normalizeSingle<any>(res.data);
    },

    async cancelAudit(id: string): Promise<{ id: string; status: string; message: string }> {
      const res = await ptkClient.post(API.ADMIN_V2.FIRMWARE.CANCEL_AUDIT(id));
      return normalizeSingle<{ id: string; status: string; message: string }>(res.data);
    },

    async retryAudit(id: string): Promise<{ new_audit_id: string; original_audit_id: string; status: string }> {
      const res = await ptkClient.post(API.ADMIN_V2.FIRMWARE.RETRY_AUDIT(id));
      return normalizeSingle<{ new_audit_id: string; original_audit_id: string; status: string }>(res.data);
    },

    async getAssets(
      params: import('../types').PlatformFirmwareAssetListParams = {}
    ): Promise<PaginatedResult<import('../types').PlatformFirmwareAssetItem>> {
      const res = await ptkClient.get(API.ADMIN_V2.FIRMWARE.ASSETS, { params });
      return normalizePaginated<import('../types').PlatformFirmwareAssetItem>(
        res.data,
        params.limit || 50,
        params.offset || 0
      );
    },

    async deleteAsset(id: string): Promise<{ asset_id: string; blob_purged: boolean }> {
      const res = await ptkClient.delete(API.ADMIN_V2.FIRMWARE.DELETE_ASSET(id));
      return normalizeSingle<{ asset_id: string; blob_purged: boolean }>(res.data);
    },

    async getFindings(
      params: import('../types').PlatformFirmwareFindingListParams = {}
    ): Promise<PaginatedResult<import('../types').PlatformFirmwareFindingItem>> {
      const res = await ptkClient.get(API.ADMIN_V2.FIRMWARE.FINDINGS, { params });
      return normalizePaginated<import('../types').PlatformFirmwareFindingItem>(
        res.data,
        params.limit || 50,
        params.offset || 0
      );
    },

    async getSBOM(
      params: import('../types').PlatformFirmwareSBOMListParams = {}
    ): Promise<PaginatedResult<import('../types').PlatformFirmwareSBOMItem>> {
      const res = await ptkClient.get(API.ADMIN_V2.FIRMWARE.SBOM, { params });
      return normalizePaginated<import('../types').PlatformFirmwareSBOMItem>(
        res.data,
        params.limit || 50,
        params.offset || 0
      );
    },

    async getSystemStatus(): Promise<import('../types').PlatformFirmwareSystemStatus> {
      const res = await ptkClient.get(API.ADMIN_V2.FIRMWARE.SYSTEM);
      return normalizeSingle<import('../types').PlatformFirmwareSystemStatus>(res.data);
    },

    async runJanitor(): Promise<import('../types').PlatformFirmwareJanitorResult> {
      const res = await ptkClient.post(API.ADMIN_V2.FIRMWARE.RUN_JANITOR);
      return normalizeSingle<import('../types').PlatformFirmwareJanitorResult>(res.data);
    },
  },

  llmObservability: {
    /**
     * Headline usage, cost, error and latency totals for a time range.
     * GET /api/v2/admin/llm-observability/summary
     */
    async getSummary(
      params: import('../types').LlmObservabilityParams = {}
    ): Promise<import('../types').LlmSummary> {
      const res = await llmGet(API.ADMIN_V2.LLM_OBSERVABILITY.SUMMARY, params);
      return normalizeSingle<import('../types').LlmSummary>(res.data);
    },

    /**
     * Zero-filled usage buckets over time.
     * GET /api/v2/admin/llm-observability/timeseries
     */
    async getTimeseries(
      params: import('../types').LlmObservabilityParams = {}
    ): Promise<import('../types').LlmTimeseries> {
      const res = await llmGet(API.ADMIN_V2.LLM_OBSERVABILITY.TIMESERIES, params);
      return normalizeSingle<import('../types').LlmTimeseries>(res.data);
    },

    /**
     * Usage grouped by model.
     * GET /api/v2/admin/llm-observability/by-model
     */
    async getByModel(
      params: import('../types').LlmObservabilityParams = {}
    ): Promise<{ items: import('../types').LlmModelUsage[] }> {
      const res = await llmGet(API.ADMIN_V2.LLM_OBSERVABILITY.BY_MODEL, params);
      return normalizeSingle<{ items: import('../types').LlmModelUsage[] }>(res.data);
    },

    /**
     * Usage grouped by product feature.
     * GET /api/v2/admin/llm-observability/by-feature
     */
    async getByFeature(
      params: import('../types').LlmObservabilityParams = {}
    ): Promise<{ items: import('../types').LlmFeatureUsage[] }> {
      const res = await llmGet(API.ADMIN_V2.LLM_OBSERVABILITY.BY_FEATURE, params);
      return normalizeSingle<{ items: import('../types').LlmFeatureUsage[] }>(res.data);
    },

    /**
     * Paginated call spans.
     * GET /api/v2/admin/llm-observability/spans
     */
    async getSpans(
      params: import('../types').LlmObservabilityParams = {}
    ): Promise<import('../types').LlmSpansPage> {
      const res = await llmGet(API.ADMIN_V2.LLM_OBSERVABILITY.SPANS, params);
      return normalizeSingle<import('../types').LlmSpansPage>(res.data);
    },

    /**
     * All spans of one trace.
     * GET /api/v2/admin/llm-observability/traces/{trace_id}
     */
    async getTrace(traceId: string): Promise<import('../types').LlmTrace> {
      const res = await llmGet(API.ADMIN_V2.LLM_OBSERVABILITY.TRACE(traceId));
      return normalizeSingle<import('../types').LlmTrace>(res.data);
    },

    /**
     * Stored (redacted, size-capped) prompt and response of one span. Admin-only; every call is audited
     * server-side and the server refuses to answer if it cannot write that audit row.
     * POST /api/v2/admin/llm-observability/traces/{trace_id}/spans/{span_id}/payload/reveal
     */
    async revealPayload(traceId: string, spanId: string): Promise<import('../types').LlmPayloadReveal> {
      const res = await llmPost(API.ADMIN_V2.LLM_OBSERVABILITY.REVEAL_PAYLOAD(traceId, spanId));
      return normalizeSingle<import('../types').LlmPayloadReveal>(res.data);
    },
  },
};
