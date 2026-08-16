// Path: src/features/platform-admin/hooks/use-platform-admin.ts
// TanStack Query & React hooks for Platform Admin V2 (FE-V2-PLATFORM-ADMIN-2)

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { platformAdminAPI } from '../services/platform-admin.service';
import type {
  PlatformUserListParams,
  PlatformOrgListParams,
  PlatformAuditLogListParams,
  UpdatePlatformUserStatusPayload,
  UpdatePlatformRolePayload,
  UpdateOrganizationStatusPayload,
  UpdateOrganizationPlanPayload,
  AddOrganizationMemberPayload,
  UpdateOrganizationMemberRolePayload,
  UpdateToolConfigPayload,
  CreatePlanPayload,
  UpdatePlanPayload,
  UpdatePlanEntitlementsPayload,
} from '../types';

export const platformAdminKeys = {
  all: ['platform-admin'] as const,
  overview: () => [...platformAdminKeys.all, 'overview'] as const,
  health: () => [...platformAdminKeys.all, 'health'] as const,
  users: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'users', params] as const,
  user: (id: string) => [...platformAdminKeys.all, 'user', id] as const,
  organizations: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'organizations', params] as const,
  organization: (id: string) => [...platformAdminKeys.all, 'organization', id] as const,
  tools: () => [...platformAdminKeys.all, 'tools'] as const,
  plans: () => [...platformAdminKeys.all, 'plans'] as const,
  auditLogs: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'audit-logs', params] as const,
};

// ─── Query Hooks ──────────────────────────────────────────────────────────────

/**
 * Fetch global platform overview metrics and health summary.
 */
export function usePlatformOverview() {
  return useQuery({
    queryKey: platformAdminKeys.overview(),
    queryFn: () => platformAdminAPI.overview(),
    staleTime: 15_000,
  });
}

/**
 * Fetch subsystem health and infrastructure telemetry.
 */
export function usePlatformHealth(options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: platformAdminKeys.health(),
    queryFn: () => platformAdminAPI.health.get(),
    staleTime: 10_000,
    refetchInterval: options?.refetchInterval ?? 30_000,
  });
}

/**
 * Fetch paginated list of platform users with filters.
 */
export function usePlatformUsers(params?: PlatformUserListParams) {
  return useQuery({
    queryKey: platformAdminKeys.users((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.users.list(params),
    staleTime: 30_000,
  });
}

/**
 * Fetch a single platform user detail with organization memberships.
 */
export function usePlatformUser(userId: string | null | undefined) {
  return useQuery({
    queryKey: platformAdminKeys.user(userId ?? ''),
    queryFn: () => platformAdminAPI.users.getById(userId!),
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
}

/**
 * Fetch paginated list of platform organizations.
 */
export function usePlatformOrganizations(params?: PlatformOrgListParams) {
  return useQuery({
    queryKey: platformAdminKeys.organizations((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.organizations.list(params),
    staleTime: 30_000,
  });
}

/**
 * Fetch a single organization detail with member roster.
 */
export function usePlatformOrganization(orgId: string | null | undefined) {
  return useQuery({
    queryKey: platformAdminKeys.organization(orgId ?? ''),
    queryFn: () => platformAdminAPI.organizations.getById(orgId!),
    enabled: Boolean(orgId),
    staleTime: 30_000,
  });
}

/**
 * Fetch list of scanner tools and fleet configurations.
 */
export function usePlatformTools() {
  return useQuery({
    queryKey: platformAdminKeys.tools(),
    queryFn: () => platformAdminAPI.tools.list(),
    staleTime: 60_000,
  });
}

/**
 * Fetch list of subscription plan tiers and entitlements.
 */
export function usePlatformPlans() {
  return useQuery({
    queryKey: platformAdminKeys.plans(),
    queryFn: () => platformAdminAPI.plans.list(),
    staleTime: 60_000,
  });
}

/**
 * Fetch centralized platform audit log stream.
 */
export function usePlatformAuditLogs(params?: PlatformAuditLogListParams) {
  return useQuery({
    queryKey: platformAdminKeys.auditLogs((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.auditLogs.list(params),
    staleTime: 20_000,
  });
}

// ─── Mutation Hooks ───────────────────────────────────────────────────────────

/**
 * Update user account status (ACTIVE / SUSPENDED).
 */
export function useUpdatePlatformUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: UpdatePlatformUserStatusPayload }) =>
      platformAdminAPI.users.updateStatus(userId, payload),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.users() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.user(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Grant or revoke platform admin authority.
 */
export function useUpdatePlatformRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: UpdatePlatformRolePayload }) =>
      platformAdminAPI.users.updatePlatformRole(userId, payload),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.users() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.user(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Suspend or reactivate organization tenant.
 */
export function useUpdateOrganizationStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload: UpdateOrganizationStatusPayload }) =>
      platformAdminAPI.organizations.updateStatus(orgId, payload),
    onSuccess: (_, { orgId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Update organization subscription plan tier.
 */
export function useUpdateOrganizationPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload: UpdateOrganizationPlanPayload }) =>
      platformAdminAPI.organizations.updatePlan(orgId, payload),
    onSuccess: (_, { orgId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Add member to organization.
 */
export function useAddOrganizationMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload: AddOrganizationMemberPayload }) =>
      platformAdminAPI.organizations.addMember(orgId, payload),
    onSuccess: (_, { orgId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Update member role in organization.
 */
export function useUpdateOrganizationMemberRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orgId,
      userId,
      payload,
    }: {
      orgId: string;
      userId: string;
      payload: UpdateOrganizationMemberRolePayload;
    }) => platformAdminAPI.organizations.updateMemberRole(orgId, userId, payload),
    onSuccess: (_, { orgId, userId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.user(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Remove member from organization.
 */
export function useRemoveOrganizationMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, userId }: { orgId: string; userId: string }) =>
      platformAdminAPI.organizations.removeMember(orgId, userId),
    onSuccess: (_, { orgId, userId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.user(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Update scanner tool configuration.
 */
export function useUpdatePlatformTool() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ toolId, payload }: { toolId: string; payload: UpdateToolConfigPayload }) =>
      platformAdminAPI.tools.update(toolId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.tools() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.health() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Create new subscription plan tier.
 */
export function useCreatePlatformPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreatePlanPayload) => platformAdminAPI.plans.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.plans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Update subscription plan metadata.
 */
export function useUpdatePlatformPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, payload }: { planId: string; payload: UpdatePlanPayload }) =>
      platformAdminAPI.plans.update(planId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.plans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Reconcile feature entitlements for a subscription plan tier.
 */
export function useUpdatePlanEntitlements() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, payload }: { planId: string; payload: UpdatePlanEntitlementsPayload }) =>
      platformAdminAPI.plans.updateEntitlements(planId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.plans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}
