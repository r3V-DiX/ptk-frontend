// Path: src/features/platform-admin/hooks/use-platform-admin.ts
// TanStack Query & React hooks for Platform Admin V2 (FE-V2-PLATFORM-ADMIN-2)

'use client';

import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { dispatchQuotaUpdated } from '@/lib/api/client';
import { platformAdminAPI } from '../services/platform-admin.service';
import type {
  PlatformUserListParams,
  PlatformUserLoginHistoryParams,
  PlatformUserScansParams,
  PlatformOrgListParams,
  PlatformAuditLogListParams,
  UpdatePlatformUserStatusPayload,
  UpdatePlatformRolePayload,
  UpdateOrganizationStatusPayload,
  UpdateOrganizationPlanPayload,
  UpdateOrganizationQuotasPayload,
  TransferOrganizationOwnershipPayload,
  ArchiveOrganizationPayload,
  RestoreOrganizationPayload,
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
  runnersHealth: () => [...platformAdminKeys.all, 'runners-health'] as const,
  users: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'users', params] as const,
  user: (id: string) => [...platformAdminKeys.all, 'user', id] as const,
  userSessions: (id: string) => [...platformAdminKeys.all, 'user', id, 'sessions'] as const,
  userLoginHistory: (id: string, params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'user', id, 'login-history', params] as const,
  userScans: (id: string, params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'user', id, 'scans', params] as const,
  organizations: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'organizations', params] as const,
  organization: (id: string) => [...platformAdminKeys.all, 'organization', id] as const,
  tools: () => [...platformAdminKeys.all, 'tools'] as const,
  plans: () => [...platformAdminKeys.all, 'plans'] as const,
  scans: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'scans', params] as const,
  scheduledScans: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'scheduled-scans', params] as const,
  scheduledScan: (id: string) => [...platformAdminKeys.all, 'scheduled-scans', id] as const,
  scheduledScansStats: () => [...platformAdminKeys.all, 'scheduled-scans', 'stats'] as const,
  scheduledScansConfig: () => [...platformAdminKeys.all, 'scheduled-scans', 'config'] as const,
  scheduledScansAnalytics: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'scheduled-scans', 'analytics', params] as const,
  scheduledScanHistory: (id: string, params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'scheduled-scans', id, 'history', params] as const,
  severityRules: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'severity-rules', params] as const,
  privacyRequests: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'privacy', 'requests', params] as const,
  privacyRequest: (id: string) => [...platformAdminKeys.all, 'privacy', 'request', id] as const,
  privacyStats: () => [...platformAdminKeys.all, 'privacy', 'stats'] as const,
  auditLogs: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'audit-logs', params] as const,
  auditLogStats: () => [...platformAdminKeys.all, 'audit-logs', 'stats'] as const,
  systemLogs: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'system-logs', params] as const,
  systemLogLevels: () => [...platformAdminKeys.all, 'system-logs', 'levels'] as const,
  billingMetrics: () => [...platformAdminKeys.all, 'billing', 'metrics'] as const,
  billingTransactions: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'billing', 'transactions', params] as const,
  billingLogs: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'billing', 'logs', params] as const,
  announcements: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'announcements', params] as const,
  announcement: (id: string) => [...platformAdminKeys.all, 'announcement', id] as const,
  inquiries: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'inquiries', params] as const,
  inquiry: (id: string) => [...platformAdminKeys.all, 'inquiry', id] as const,
  websocketStats: () => [...platformAdminKeys.all, 'websocket-stats'] as const,
  firmwareOverview: () => [...platformAdminKeys.all, 'firmware', 'overview'] as const,
  firmwareAudits: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'firmware', 'audits', params] as const,
  firmwareAudit: (id: string) => [...platformAdminKeys.all, 'firmware', 'audit', id] as const,
  firmwareAssets: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'firmware', 'assets', params] as const,
  firmwareFindings: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'firmware', 'findings', params] as const,
  firmwareSBOM: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'firmware', 'sbom', params] as const,
  firmwareSystem: () => [...platformAdminKeys.all, 'firmware', 'system'] as const,
  llmSummary: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'llm-observability', 'summary', params] as const,
  llmTimeseries: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'llm-observability', 'timeseries', params] as const,
  llmByModel: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'llm-observability', 'by-model', params] as const,
  llmByFeature: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'llm-observability', 'by-feature', params] as const,
  llmSpans: (params: Record<string, unknown> = {}) => [...platformAdminKeys.all, 'llm-observability', 'spans', params] as const,
  llmTrace: (traceId: string) => [...platformAdminKeys.all, 'llm-observability', 'trace', traceId] as const,
};

// ─── Query & Mutation Hooks ──────────────────────────────────────────────────

/**
 * Fetch global platform overview metrics and health summary.
 */
export function usePlatformOverview() {
  return useQuery({
    queryKey: platformAdminKeys.overview(),
    queryFn: () => platformAdminAPI.overview(),
    staleTime: 30_000,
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
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Fetch live WebSocket telemetry and connection diagnostics.
 */
export function useWebSocketStats(options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: platformAdminKeys.websocketStats(),
    queryFn: () => platformAdminAPI.websocket.getStats(),
    staleTime: 10_000,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Trigger a live diagnostic broadcast ping over WebSocket.
 */
export function useTestBroadcast() {
  return useMutation({
    mutationFn: (payload: { channel?: string; message?: string } = {}) =>
      platformAdminAPI.websocket.testBroadcast(payload),
  });
}

/**
 * Self-healing action: Restart the async Redis WebSocket listener.
 */
export function useRestartWebSocketListener() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => platformAdminAPI.websocket.restartListener(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.health() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.websocketStats() });
    },
  });
}

/**
 * Fetch Docker runtime status, runner images, and tool mappings.
 */
export function useRunnersHealth(options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: platformAdminKeys.runnersHealth(),
    queryFn: () => platformAdminAPI.health.getRunnersHealth(),
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Trigger a 1-second ping test inside a specific container runner or tool.
 */
export function useTestRunner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: string | { runnerId?: string; toolId?: string }) => platformAdminAPI.health.testRunner(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.runnersHealth() });
    },
  });
}

/**
 * Fetch paginated list of platform users with filters.
 */
export function usePlatformUsers(
  params?: PlatformUserListParams,
  options?: {
    /** Keep showing the previous result while a new search/filter/page loads (no skeleton flash). */
    keepPreviousData?: boolean;
  }
) {
  return useQuery({
    queryKey: platformAdminKeys.users((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.users.list(params),
    staleTime: 30_000,
    placeholderData: options?.keepPreviousData ? keepPreviousData : undefined,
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
 * Fetch real active sessions and connected devices for a user.
 */
export function usePlatformUserSessions(userId: string | null | undefined) {
  return useQuery({
    queryKey: platformAdminKeys.userSessions(userId ?? ''),
    queryFn: () => platformAdminAPI.users.listSessions(userId!),
    enabled: Boolean(userId),
    staleTime: 15_000,
  });
}

/**
 * Fetch real authentication & security login history logs for a user.
 */
export function usePlatformUserLoginHistory(
  userId: string | null | undefined,
  params?: PlatformUserLoginHistoryParams
) {
  return useQuery({
    queryKey: platformAdminKeys.userLoginHistory(userId ?? '', (params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.users.loginHistory(userId!, params),
    enabled: Boolean(userId),
    staleTime: 20_000,
  });
}

/**
 * Fetch real security scans initiated by a user with server-side pagination and filters.
 */
export function usePlatformUserScans(
  userId: string | null | undefined,
  params?: PlatformUserScansParams
) {
  return useQuery({
    queryKey: platformAdminKeys.userScans(userId ?? '', (params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.users.listScans(userId!, params),
    enabled: Boolean(userId),
    staleTime: 20_000,
  });
}

/**
 * Revoke a single active user session.
 */
export function useRevokePlatformUserSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, sessionId }: { userId: string; sessionId: string }) =>
      platformAdminAPI.users.revokeSession(userId, sessionId),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.userSessions(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.user(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.userLoginHistory(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Revoke all active sessions for a user (sign out all devices).
 */
export function useRevokeAllPlatformUserSessions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId }: { userId: string }) =>
      platformAdminAPI.users.revokeAllSessions(userId),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.userSessions(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.user(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.userLoginHistory(userId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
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

/**
 * Fetch database-wide audit KPI statistics.
 */
export function usePlatformAuditLogStats() {
  return useQuery({
    queryKey: platformAdminKeys.auditLogStats(),
    queryFn: () => platformAdminAPI.auditLogs.stats(),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

/**
 * Fetch operational platform system logs.
 */
export function usePlatformSystemLogs(params?: import('../types').PlatformSystemLogParams) {
  return useQuery({
    queryKey: platformAdminKeys.systemLogs((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.systemLogs.list(params),
    staleTime: 5_000,
  });
}

/**
 * Fetch registered system logger levels.
 */
export function useSystemLogLevels() {
  return useQuery({
    queryKey: platformAdminKeys.systemLogLevels(),
    queryFn: () => platformAdminAPI.systemLogs.getLevels(),
    staleTime: 15_000,
  });
}

/**
 * Update logger level dynamically at runtime.
 */
export function useSetSystemLogLevel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ loggerName, level }: { loggerName: string; level: string }) =>
      platformAdminAPI.systemLogs.setLevel(loggerName, level),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.systemLogLevels() });
      queryClient.invalidateQueries({ queryKey: [...platformAdminKeys.all, 'system-logs'] });
    },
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
      queryClient.invalidateQueries({ queryKey: ['organization-policy'] });
      queryClient.invalidateQueries({ queryKey: ['organization-entitlements'] });
      dispatchQuotaUpdated();
    },
  });
}

/**
 * Configure organization quota overrides.
 */
export function useUpdateOrganizationQuotas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload: UpdateOrganizationQuotasPayload }) =>
      platformAdminAPI.organizations.updateQuotas(orgId, payload),
    onSuccess: (_, { orgId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
      queryClient.invalidateQueries({ queryKey: ['organization-policy'] });
      queryClient.invalidateQueries({ queryKey: ['organization-entitlements'] });
      dispatchQuotaUpdated();
    },
  });
}

/**
 * Atomically transfer organization ownership.
 */
export function useTransferOrganizationOwnership() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload: TransferOrganizationOwnershipPayload }) =>
      platformAdminAPI.organizations.transferOwnership(orgId, payload),
    onSuccess: (_, { orgId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Archive (decommission) an organization.
 */
export function useArchiveOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload?: ArchiveOrganizationPayload }) =>
      platformAdminAPI.organizations.archive(orgId, payload),
    onSuccess: (_, { orgId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Restore an archived organization.
 */
export function useRestoreOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload?: RestoreOrganizationPayload }) =>
      platformAdminAPI.organizations.restore(orgId, payload),
    onSuccess: (_, { orgId }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organization(orgId) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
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

function invalidateAllPlanCaches(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: platformAdminKeys.plans() });
  queryClient.invalidateQueries({ queryKey: platformAdminKeys.organizations() });
  queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
  queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
  queryClient.invalidateQueries({ queryKey: ['billing', 'plans'] });
  queryClient.invalidateQueries({ queryKey: ['onboarding', 'plans'] });
  queryClient.invalidateQueries({ queryKey: ['organization-policy'] });
  queryClient.invalidateQueries({ queryKey: ['organization-entitlements'] });
  queryClient.invalidateQueries({ queryKey: ['organization-entitlements-map'] });
  dispatchQuotaUpdated();
}

/**
 * Create new subscription plan tier.
 */
export function useCreatePlatformPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreatePlanPayload) => platformAdminAPI.plans.create(payload),
    onSuccess: () => {
      invalidateAllPlanCaches(queryClient);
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
      invalidateAllPlanCaches(queryClient);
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
      invalidateAllPlanCaches(queryClient);
    },
  });
}

/**
 * Activate or deactivate a subscription plan.
 */
export function useUpdatePlatformPlanStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, payload }: { planId: string; payload: import('../types').UpdatePlanStatusPayload }) =>
      platformAdminAPI.plans.updateStatus(planId, payload),
    onSuccess: () => {
      invalidateAllPlanCaches(queryClient);
    },
  });
}

/**
 * Delete a subscription plan tier.
 */
export function useDeletePlatformPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: string) => platformAdminAPI.plans.delete(planId),
    onSuccess: () => {
      invalidateAllPlanCaches(queryClient);
    },
  });
}

// ─── Scans & Fleet Hooks (FE-V2-ADMIN-PARITY-1) ───────────────────────────────

/**
 * Fetch cluster-wide scans with filters.
 */
export function usePlatformScans(params?: import('../types').PlatformScanListParams, options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: platformAdminKeys.scans((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.scans.list(params),
    staleTime: 10_000,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Fetch scheduled recurring scan fleet.
 */
export function usePlatformScheduledScans(
  params?: import('../types').PlatformScheduledScanListParams,
  options?: { refetchInterval?: number | false },
) {
  return useQuery({
    queryKey: platformAdminKeys.scheduledScans((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.scheduledScans.list(params),
    staleTime: 15_000,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Emergency pause or resume of scheduled scan schedule.
 */
export function useUpdateScheduledScanStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: import('../types').UpdateScheduledScanStatusPayload }) =>
      platformAdminAPI.scheduledScans.updateStatus(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScan(id) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Fetch platform scheduled scans statistics and fleet telemetry.
 */
export function usePlatformScheduledScansStats(options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: platformAdminKeys.scheduledScansStats(),
    queryFn: () => platformAdminAPI.scheduledScans.getStats(),
    staleTime: 15_000,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Fetch scheduler SLA metrics, 24-hour fleet capacity timeline, and failure analytics.
 */
export function usePlatformSchedulerAnalytics(options?: {
  window_hours?: number;
  sla_target_seconds?: number;
  refetchInterval?: number | false;
}) {
  const window_hours = options?.window_hours ?? 24;
  const sla_target_seconds = options?.sla_target_seconds ?? 60;

  return useQuery({
    queryKey: platformAdminKeys.scheduledScansAnalytics({ window_hours, sla_target_seconds }),
    queryFn: () => platformAdminAPI.scheduledScans.getAnalytics(window_hours, sla_target_seconds),
    staleTime: 30_000,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Fetch live dynamic runtime scheduler configuration.
 */
export function usePlatformSchedulerConfig() {
  return useQuery({
    queryKey: platformAdminKeys.scheduledScansConfig(),
    queryFn: () => platformAdminAPI.scheduledScans.getConfig(),
    staleTime: 10_000,
  });
}

/**
 * Fetch single scheduled scan details across organizations.
 */
export function usePlatformScheduledScan(id: string | null | undefined) {
  return useQuery({
    queryKey: platformAdminKeys.scheduledScan(id ?? ''),
    queryFn: () => platformAdminAPI.scheduledScans.getById(id!),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

/**
 * Fetch execution history for any scheduled scan.
 */
export function usePlatformScheduledScanHistory(
  id: string | null | undefined,
  limit = 20,
  offset = 0,
) {
  return useQuery({
    queryKey: platformAdminKeys.scheduledScanHistory(id ?? '', { limit, offset }),
    queryFn: () => platformAdminAPI.scheduledScans.getHistory(id!, limit, offset),
    enabled: Boolean(id),
    staleTime: 10_000,
  });
}

/**
 * Platform Admin on-demand trigger ("Run Now").
 */
export function useAdminRunNowScheduledScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => platformAdminAPI.scheduledScans.runNow(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScan(id) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScanHistory(id) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Platform Admin emergency delete of a scheduled scan.
 */
export function useAdminDeleteScheduledScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => platformAdminAPI.scheduledScans.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Platform Admin force Celery Beat dispatch cycle.
 */
export function useAdminForceBeatDispatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => platformAdminAPI.scheduledScans.forceDispatch(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Platform Admin clear stale scheduler execution locks in Redis.
 */
export function useAdminClearSchedulerLocks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => platformAdminAPI.scheduledScans.clearLocks(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Platform Admin fast-forward all overdue schedules strictly into future recurrence.
 */
export function useAdminFastForwardOverdue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => platformAdminAPI.scheduledScans.fastForwardOverdue(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Platform Admin trigger asynchronous stale scan reaper.
 */
export function useAdminReapStaleScans() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => platformAdminAPI.scheduledScans.reapStale(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Update dynamic runtime scheduler configuration.
 */
export function useUpdateSchedulerConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Partial<import('../types').SchedulerRuntimeConfig>) =>
      platformAdminAPI.scheduledScans.updateConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansConfig() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Reset dynamic scheduler configuration to factory defaults.
 */
export function useResetSchedulerConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => platformAdminAPI.scheduledScans.resetConfig(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansConfig() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Fast toggle for cluster-wide emergency dispatch pause.
 */
export function useToggleEmergencyPause() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ paused, reason }: { paused: boolean; reason?: string }) =>
      platformAdminAPI.scheduledScans.toggleEmergencyPause(paused, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansConfig() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

// ─── Severity Rules Hooks (FE-V2-ADMIN-PARITY-1) ──────────────────────────────

/**
 * Fetch severity normalization rules in priority order.
 */
export function usePlatformSeverityRules(params?: import('../types').PlatformSeverityRuleListParams) {
  return useQuery({
    queryKey: platformAdminKeys.severityRules((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.severityRules.list(params),
    staleTime: 30_000,
  });
}

/**
 * Create a new severity normalization rule.
 */
export function useCreatePlatformSeverityRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: import('../types').CreateSeverityRulePayload) =>
      platformAdminAPI.severityRules.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.severityRules() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Update an existing severity normalization rule.
 */
export function useUpdatePlatformSeverityRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ruleId, payload }: { ruleId: string; payload: import('../types').UpdateSeverityRulePayload }) =>
      platformAdminAPI.severityRules.update(ruleId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.severityRules() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Delete a severity normalization rule.
 */
export function useDeletePlatformSeverityRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ruleId: string) => platformAdminAPI.severityRules.delete(ruleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.severityRules() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Re-evaluate and apply active severity rules to a specific scan.
 */
export function useApplySeverityRules() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (scanId: string) => platformAdminAPI.severityRules.applyToScan(scanId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

// ─── Privacy & DPDP Hooks (FE-V2-ADMIN-PARITY-1) ──────────────────────────────

/**
 * Fetch platform privacy requests with SLA calculations.
 */
export function usePlatformPrivacyRequests(
  params?: import('../types').PlatformPrivacyRequestListParams,
  options?: { refetchInterval?: number | false },
) {
  return useQuery({
    queryKey: platformAdminKeys.privacyRequests((params ?? {}) as Record<string, unknown>),
    queryFn: () => platformAdminAPI.privacy.list(params),
    staleTime: 15_000,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Fetch single privacy request detail.
 */
export function usePlatformPrivacyRequest(id: string | null | undefined) {
  return useQuery({
    queryKey: platformAdminKeys.privacyRequest(id ?? ''),
    queryFn: () => platformAdminAPI.privacy.getById(id!),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

/**
 * Update privacy request status or admin notes.
 */
export function useUpdatePlatformPrivacyRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: import('../types').UpdatePrivacyRequestPayload }) =>
      platformAdminAPI.privacy.update(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.privacyRequests() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.privacyRequest(id) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.privacyStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Trigger immediate administrative erasure or export processing.
 */
export function useProcessPlatformPrivacyRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => platformAdminAPI.privacy.process(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.privacyRequests() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.privacyRequest(id) });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.privacyStats() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.scans() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.auditLogs() });
    },
  });
}

/**
 * Fetch platform-wide consent telemetry and privacy request queue counts.
 */
export function usePlatformPrivacyStats() {
  return useQuery({
    queryKey: platformAdminKeys.privacyStats(),
    queryFn: () => platformAdminAPI.privacy.stats(),
    staleTime: 30_000,
  });
}

/**
 * Fetch platform revenue telemetry and subscription MRR metrics.
 */
export function usePlatformBillingMetrics() {
  return useQuery({
    queryKey: platformAdminKeys.billingMetrics(),
    queryFn: () => platformAdminAPI.billing.getMetrics(),
    staleTime: 15_000,
  });
}

/**
 * Fetch paginated platform billing payments & subscriptions.
 */
export function usePlatformBillingTransactions(params?: import('../types').PlatformBillingTransactionListParams) {
  return useQuery({
    queryKey: platformAdminKeys.billingTransactions((params as Record<string, unknown>) ?? {}),
    queryFn: () => platformAdminAPI.billing.listTransactions(params),
    staleTime: 10_000,
  });
}

/**
 * Fetch paginated platform billing audit log stream.
 */
export function usePlatformBillingLogs(params?: { limit?: number; offset?: number; search?: string; action?: string; sort?: string }) {
  return useQuery({
    queryKey: platformAdminKeys.billingLogs((params as Record<string, unknown>) ?? {}),
    queryFn: () => platformAdminAPI.billing.listLogs(params),
    staleTime: 10_000,
  });
}

// ─── Platform Announcements Hooks ─────────────────────────────────────────────

/**
 * Fetch paginated list of platform announcements.
 */
export function usePlatformAnnouncements(params?: import('../types').PlatformAnnouncementListParams) {
  return useQuery({
    queryKey: platformAdminKeys.announcements((params as Record<string, unknown>) ?? {}),
    queryFn: () => platformAdminAPI.announcements.list(params),
    staleTime: 10_000,
  });
}

/**
 * Fetch single platform announcement detail.
 */
export function usePlatformAnnouncement(id: string) {
  return useQuery({
    queryKey: platformAdminKeys.announcement(id),
    queryFn: () => platformAdminAPI.announcements.getById(id),
    enabled: Boolean(id),
  });
}

/**
 * Mutation hook to create and broadcast a new announcement.
 */
export function useCreatePlatformAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: import('../types').CreateAnnouncementPayload) =>
      platformAdminAPI.announcements.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.all });
    },
  });
}

/**
 * Mutation hook to render real-time live preview of an announcement.
 */
export function useAnnouncementPreview() {
  return useMutation({
    mutationFn: (payload: import('../types').AnnouncementPreviewPayload) =>
      platformAdminAPI.announcements.preview(payload),
  });
}

/**
 * Query hook to get estimated recipient counts for an announcement.
 */
export function useAnnouncementRecipientsSummary(
  targetType: string,
  userIds?: string[],
  externalEmails?: string[],
) {
  return useQuery({
    queryKey: [
      ...platformAdminKeys.all,
      'announcements',
      'summary',
      targetType,
      userIds?.join(',') || '',
      externalEmails?.join(',') || '',
    ],
    queryFn: () =>
      platformAdminAPI.announcements.getRecipientsSummary(targetType, userIds, externalEmails),
    staleTime: 15_000,
    enabled:
      targetType === 'ALL_USERS' ||
      (targetType === 'SPECIFIC_USERS' && Boolean(userIds?.length)) ||
      (targetType === 'EXTERNAL_EMAILS' && Boolean(externalEmails?.length)),
  });
}

/**
 * Mutation hook to send a single [TEST] email without creating a broadcast record.
 */
export function useSendTestAnnouncement() {
  return useMutation({
    mutationFn: (payload: import('../types').SendTestAnnouncementPayload) =>
      platformAdminAPI.announcements.sendTest(payload),
  });
}

/**
 * Query hook to fetch bundled promotional email templates.
 */
export function useAnnouncementPromoTemplates() {
  return useQuery({
    queryKey: [...platformAdminKeys.all, 'announcements', 'promo-templates'],
    queryFn: () => platformAdminAPI.announcements.getPromoTemplates(),
    staleTime: 5 * 60_000,
  });
}

/**
 * Mutation hook to delete an announcement from broadcast history.
 */
export function useDeletePlatformAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => platformAdminAPI.announcements.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.all });
    },
  });
}

/**
 * Query hook to list platform contact inquiries with filters and KPIs.
 */
export function usePlatformInquiries(params?: import('../types').PlatformInquiryListParams) {
  return useQuery({
    queryKey: platformAdminKeys.inquiries((params as Record<string, unknown>) ?? {}),
    queryFn: () => platformAdminAPI.inquiries.list(params),
    staleTime: 5_000,
    refetchOnWindowFocus: true,
  });
}

/**
 * Fetch single platform contact inquiry detail.
 */
export function usePlatformInquiry(id: string) {
  return useQuery({
    queryKey: platformAdminKeys.inquiry(id),
    queryFn: () => platformAdminAPI.inquiries.get(id),
    enabled: Boolean(id),
  });
}

/**
 * Mutation hook to update contact inquiry status or admin notes.
 */
export function useUpdatePlatformInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: import('../types').UpdatePlatformInquiryPayload }) =>
      platformAdminAPI.inquiries.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.all });
    },
  });
}

/**
 * Mutation hook to delete a contact inquiry.
 */
export function useDeletePlatformInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => platformAdminAPI.inquiries.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.all });
    },
  });
}

// ─── Platform Firmware Hooks (split into dedicated file) ─────────────────
export * from './use-platform-firmware';




