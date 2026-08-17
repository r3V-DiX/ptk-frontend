// Path: src/features/platform-admin/types.ts
// Authoritative TypeScript contracts for Pentoolkit Platform Admin V2 (FE-V2-PLATFORM-ADMIN-2)

// ─── Shared Pagination ────────────────────────────────────────────────────────

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

// ─── Platform Overview & Health ───────────────────────────────────────────────

export interface PlatformOverviewMetrics {
  total_users: number;
  active_users: number;
  suspended_users: number;
  platform_admins: number;
  total_orgs: number;
  active_orgs: number;
  suspended_orgs: number;
  total_scans: number;
  running_scans: number;
  completed_scans: number;
  failed_scans: number;
}

export interface PlatformOverviewHealthSummary {
  status: 'healthy' | 'degraded' | 'critical';
  database: string;
  redis: string;
  celery_workers: string;
}

export interface PlatformOverview {
  metrics: PlatformOverviewMetrics;
  health_summary: PlatformOverviewHealthSummary;
  recent_activity?: PlatformAuditLog[];
}

export interface PlatformHealthSubsystem {
  status: 'healthy' | 'degraded' | 'critical' | 'unknown';
  latency_ms?: number;
  message?: string;
  details?: Record<string, unknown>;
}

export interface PlatformHealth {
  status: 'healthy' | 'degraded' | 'critical';
  timestamp: string;
  version?: string;
  environment?: string;
  subsystems: {
    database: PlatformHealthSubsystem;
    redis: PlatformHealthSubsystem;
    celery_workers: PlatformHealthSubsystem;
    scanner_queue?: PlatformHealthSubsystem;
    [key: string]: PlatformHealthSubsystem | undefined;
  };
}

// ─── Platform Users ───────────────────────────────────────────────────────────

export interface PlatformUserMembership {
  org_id: string;
  org_name: string;
  org_slug: string;
  role: string;
  status: string;
  joined_at: string;
}

export interface PlatformUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'USER';
  is_platform_admin: boolean;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';
  account_type?: 'individual' | 'business' | string;
  is_email_verified?: boolean;
  profile_image?: string | null;
  created_at: string;
  updated_at?: string;
  memberships_count?: number;
}

export interface PlatformUserDetail extends PlatformUser {
  memberships: PlatformUserMembership[];
}

export interface PlatformUserListParams {
  search?: string;
  status?: string;
  is_platform_admin?: boolean;
  org_id?: string;
  limit?: number;
  offset?: number;
}

export interface UpdatePlatformUserStatusPayload {
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'PENDING';
  reason?: string;
}

export interface UpdatePlatformRolePayload {
  role?: 'ADMIN' | 'USER';
  is_platform_admin?: boolean;
  reason?: string;
}

// ─── Platform Organizations ───────────────────────────────────────────────────

export interface PlatformOrganizationMember {
  id: string;
  user_id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'owner' | 'admin' | 'analyst' | 'member' | 'viewer';
  status: 'active' | 'pending' | 'suspended';
  joined_at: string;
}

export interface PlatformOrganization {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  owner_email?: string;
  is_active: boolean;
  plan: 'FREE' | 'PRO' | 'TEAM' | 'ENTERPRISE' | string;
  created_at: string;
  updated_at?: string;
  members_count: number;
  active_scans_count?: number;
}

export interface PlatformOrganizationDetail extends PlatformOrganization {
  members: PlatformOrganizationMember[];
}

export interface PlatformOrgListParams {
  search?: string;
  status?: 'active' | 'suspended' | string;
  plan?: string;
  limit?: number;
  offset?: number;
}

export interface UpdateOrganizationStatusPayload {
  is_active: boolean;
  reason?: string;
}

export interface UpdateOrganizationPlanPayload {
  plan: 'FREE' | 'PRO' | 'TEAM' | 'ENTERPRISE' | string;
  reason?: string;
}

export interface AddOrganizationMemberPayload {
  user_id?: string;
  email?: string;
  role: 'owner' | 'admin' | 'analyst' | 'member' | 'viewer';
}

export interface UpdateOrganizationMemberRolePayload {
  role: 'owner' | 'admin' | 'analyst' | 'member' | 'viewer';
}

// ─── Platform Scanner Tools ───────────────────────────────────────────────────

export interface PlatformToolConfig {
  tool_id: string;
  display_name: string;
  category: string;
  is_enabled: boolean;
  is_maintenance: boolean;
  custom_config: {
    max_concurrent?: number;
    timeout_seconds?: number;
    maintenance_mode?: boolean;
    binary_path_override?: string;
    [key: string]: unknown;
  };
  updated_at?: string;
}

export interface UpdateToolConfigPayload {
  is_enabled?: boolean;
  is_maintenance?: boolean;
  custom_config?: {
    max_concurrent?: number;
    timeout_seconds?: number;
    maintenance_mode?: boolean;
    binary_path_override?: string;
    [key: string]: unknown;
  };
  reason?: string;
}

// ─── Platform Subscription Plans & Entitlements ───────────────────────────────

export interface PlatformEntitlement {
  id?: string;
  plan_id?: string;
  feature_code: string;
  is_enabled: boolean;
}

export interface PlatformPlan {
  id: string;
  name: string;
  tier: string;
  audience?: string;
  tagline?: string | null;
  description?: string | null;
  price_monthly?: number | null;
  is_default?: boolean;
  is_active?: boolean;
  seat_limit?: number | null;
  max_seats?: number;
  max_targets?: number | null;
  max_scans_per_month?: number | null;
  max_scans_per_day?: number | null;
  entitlements: PlatformEntitlement[];
  active_org_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CreatePlanPayload {
  name: string;
  tier: string;
  audience?: string;
  tagline?: string;
  description?: string;
  price_monthly?: number;
  seat_limit?: number;
  max_seats?: number;
  max_targets?: number;
  max_scans_per_month?: number;
  max_scans_per_day?: number;
  is_default?: boolean;
  is_active?: boolean;
  entitlements?: { feature_code: string; is_enabled: boolean }[];
}

export interface UpdatePlanPayload {
  name?: string;
  tier?: string;
  audience?: string;
  tagline?: string;
  description?: string;
  price_monthly?: number;
  seat_limit?: number;
  max_seats?: number;
  max_targets?: number;
  max_scans_per_month?: number;
  max_scans_per_day?: number;
  is_default?: boolean;
  is_active?: boolean;
}

export interface UpdatePlanEntitlementsPayload {
  entitlements: {
    feature_code: string;
    is_enabled: boolean;
  }[];
}

// ─── Platform Audit Logs ──────────────────────────────────────────────────────

export interface PlatformAuditLog {
  id: string;
  action: string;
  category: string;
  level: string;
  message: string;
  user_id: string | null;
  user_email: string | null;
  org_id: string | null;
  client_ip: string | null;
  request_id: string | null;
  detail: Record<string, unknown> | null;
  created_at: string;
}

export interface PlatformAuditLogListParams {
  actor_id?: string;
  action?: string;
  category?: string;
  level?: string;
  org_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  limit?: number;
  offset?: number;
}
