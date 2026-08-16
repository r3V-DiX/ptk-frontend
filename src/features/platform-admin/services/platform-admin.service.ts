// Path: src/features/platform-admin/services/platform-admin.service.ts
// Authoritative Backend V2 Platform Admin API Service (FE-V2-PLATFORM-ADMIN-2)

import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import type {
  PlatformOverview,
  PlatformHealth,
  PlatformUser,
  PlatformUserDetail,
  PlatformUserListParams,
  UpdatePlatformUserStatusPayload,
  UpdatePlatformRolePayload,
  PlatformOrganization,
  PlatformOrganizationDetail,
  PlatformOrganizationMember,
  PlatformOrgListParams,
  UpdateOrganizationStatusPayload,
  UpdateOrganizationPlanPayload,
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
     * Reconcile feature entitlements for a subscription plan tier.
     * PUT /api/v2/admin/plans/{id}/entitlements
     */
    async updateEntitlements(planId: string, payload: UpdatePlanEntitlementsPayload): Promise<PlatformPlan> {
      const res = await ptkClient.put(API.ADMIN_V2.PLANS.UPDATE_ENTITLEMENTS(planId), payload);
      return normalizeSingle<PlatformPlan>(res.data);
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
  },
};
