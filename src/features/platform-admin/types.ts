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

export interface HostCpuMetrics {
  percent: number;
  cores: number;
  load_1m: number;
  load_5m: number;
  load_15m: number;
}

export interface HostMemoryMetrics {
  percent: number;
  total_mb: number;
  available_mb: number;
  used_mb: number;
}

export interface HostDiskMetrics {
  percent: number;
  total_gb: number;
  used_gb: number;
  free_gb: number;
}

export interface HostTelemetry {
  cpu: HostCpuMetrics;
  memory: HostMemoryMetrics;
  disk: HostDiskMetrics;
  uptime_seconds: number;
  uptime_formatted: string;
}

export interface OperationalAlert {
  id: string;
  severity: 'warning' | 'critical' | 'info';
  title: string;
  message: string;
  component: string;
  timestamp: string;
}

export interface QueueDepths {
  scans_fast: number;
  scans_slow: number;
  scans_bulk: number;
  reports: number;
  scheduler: number;
  total?: number;
  total_depth?: number;
}

export interface ScannerFleetHealth {
  running_scans: number;
  queued_scans: number;
  active_scheduled_scans: number;
  worker_status?: 'active' | 'idle' | 'degraded' | string;
}

export interface PlatformHealthSubsystem {
  name?: string;
  status: 'healthy' | 'degraded' | 'critical' | 'unknown';
  latency_ms?: number;
  message?: string;
  details?: Record<string, unknown>;
}

export interface WebSocketSubsystem extends PlatformHealthSubsystem {
  active_connections?: number;
  active_channels?: number;
  listener_alive?: boolean;
  stats?: {
    messages_received: number;
    messages_dispatched: number;
    errors: number;
    reconnects: number;
    started_at: string;
  };
}

export interface WebSocketStatsData {
  diagnostics: {
    status: string;
    listener_alive: boolean;
    active_connections: number;
    active_channels: number;
    channel_sample: string[];
    stats: {
      messages_received: number;
      messages_dispatched: number;
      errors: number;
      reconnects: number;
      started_at: string;
    };
    redis_url: string;
  };
  clients_summary: Array<{
    user_id?: string;
    org_id?: string;
    connected_at?: string;
    subscribed_channels_count: number;
    channels: string[];
  }>;
  total_clients: number;
  timestamp: string;
}

export interface TestBroadcastPayload {
  channel: string;
  message: string;
}

export interface TestBroadcastResponse {
  delivered: boolean;
  channel: string;
  latency_ms: number;
  active_recipients: number;
}

export interface PlatformHealth {
  status: 'healthy' | 'degraded' | 'critical';
  timestamp: string;
  application?: {
    version: string;
    environment: string;
    uptime_seconds?: number;
    uptime_formatted?: string;
  };
  version?: string;
  environment?: string;
  host?: HostTelemetry;
  subsystems: {
    database: PlatformHealthSubsystem;
    redis: PlatformHealthSubsystem;
    api?: PlatformHealthSubsystem;
    celery_workers: PlatformHealthSubsystem;
    scanner_queue?: PlatformHealthSubsystem;
    websocket?: WebSocketSubsystem;
    [key: string]: PlatformHealthSubsystem | WebSocketSubsystem | undefined;
  };
  celery_queues?: {
    depths: QueueDepths;
    total_depth?: number;
    broker_db?: number;
    result_backend_db?: number;
  };
  queue_depths?: QueueDepths;
  scanner_fleet?: ScannerFleetHealth;
  alerts?: OperationalAlert[];
}

export interface DockerRuntimeInfo {
  installed: boolean;
  daemon_active: boolean;
  version: string;
  enabled_in_env: boolean;
  socket_path: string;
}

export interface RunnerImageInfo {
  id: string;
  name: string;
  image: string;
  description: string;
  tools: string[];
  test_cmd: string[];
  is_present: boolean;
}

export interface ToolMappingInfo {
  tool_id: string;
  display_name: string;
  runner_image: string;
  native_available: boolean;
  preferred_mode: 'container' | 'native';
}

export interface PlatformRunnersHealth {
  docker_runtime: DockerRuntimeInfo;
  runners: RunnerImageInfo[];
  tool_mappings: ToolMappingInfo[];
  total_tools: number;
  healthy: boolean;
}

export interface RunnerTestResult {
  runner_id: string;
  tool: string;
  command: string;
  success: boolean;
  exit_code: number;
  stdout: string;
  stderr: string;
  duration_ms: number;
  fallback_used: boolean;
}

// ─── Platform Users ───────────────────────────────────────────────────────────

export interface PlatformUserMembership {
  membership_id?: string;
  org_id: string;
  org_name: string;
  org_slug?: string | null;
  role: string;
  status: string;
  joined_at: string;
  created_at?: string;
}

export interface PlatformUserUsage {
  scans_count: number;
  scheduled_scans_count: number;
}

export interface PlatformUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  firstName?: string;
  lastName?: string;
  full_name: string;
  phone?: string | null;
  role?: 'ADMIN' | 'USER' | string;
  platform_role: 'ADMIN' | 'USER' | string;
  is_platform_admin: boolean;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED' | string;
  is_active: boolean;
  account_type?: 'individual' | 'business' | string;
  is_email_verified?: boolean;
  email_verified_at?: string | null;
  is_google_linked?: boolean;
  is_microsoft_linked?: boolean;
  profile_image?: string | null;
  organizations_count: number;
  /** Normalized sign-in methods from active credentials: google | microsoft | email | unknown */
  auth_providers?: string[];
  /** Provider of the ACTIVE credential with the latest last_used_at; null/absent when never recorded */
  last_used_provider?: string | null;
  last_login_at?: string | null;
  created_at: string;
  updated_at?: string | null;
  usage?: PlatformUserUsage;
}

export interface PlatformUserSession {
  id: string;
  ip_address: string;
  user_agent?: string | null;
  device_label?: string | null;
  last_activity?: string | null;
  created_at?: string | null;
  expires_at?: string | null;
  remember_me: boolean;
}

export interface PlatformUserAuthLog {
  id: string;
  event: string;
  success: boolean;
  ip_address?: string | null;
  user_agent?: string | null;
  device_label?: string | null;
  timestamp?: string | null;
  metadata?: Record<string, unknown> | null;
  /** Set for OAUTH_SUCCESS / LOGIN_SUCCESS / REGISTER_SUCCESS: google | microsoft | email | unknown */
  inferred_provider?: string | null;
}

export interface PlatformUserRecentScan {
  id: string;
  target: string;
  status: string;
  preset: string;
  scan_mode?: string | null;
  findings_count?: number;
  created_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
}

export interface PlatformUserScansParams {
  limit?: number;
  offset?: number;
  status?: string;
}

export interface PlatformUserDetail extends PlatformUser {
  memberships: PlatformUserMembership[];
  sessions?: PlatformUserSession[];
  auth_logs?: PlatformUserAuthLog[];
  recent_scans?: PlatformUserRecentScan[];
  failed_otp_attempts?: number;
  locked_until?: string | null;
  is_locked?: boolean;
}

export interface PlatformUserLoginHistoryParams {
  limit?: number;
  offset?: number;
  status?: string;
  event_type?: string;
}

export type PlatformUserSortBy =
  | 'last_active_desc'
  | 'last_active_asc'
  | 'joined_desc'
  | 'joined_asc';

export interface PlatformUserListParams {
  search?: string;
  status?: string;
  is_platform_admin?: boolean;
  org_id?: string;
  sort_by?: PlatformUserSortBy;
  joined_from?: string;
  joined_to?: string;
  last_active_from?: string;
  last_active_to?: string;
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

export interface PlatformOrganizationOwner {
  id: string;
  full_name: string;
  email?: string | null;
}

export interface PlatformOrganizationMember {
  membership_id?: string;
  user_id: string;
  email?: string | null;
  name?: string | null;
  firstName?: string;
  lastName?: string;
  role: 'owner' | 'admin' | 'analyst' | 'member' | 'viewer' | string;
  status: 'active' | 'pending' | 'suspended' | string;
  joined_at: string;
}

export interface QuotaLimitItem {
  plan: number | null;
  override: number | null;
  effective: number | null;
}

export interface PlatformOrganizationLimits {
  members: QuotaLimitItem;
  targets: QuotaLimitItem;
  scans_per_month: QuotaLimitItem;
  scans_per_day: QuotaLimitItem;
}

export interface PlatformOrganizationUsage {
  members_count?: number;
  targets_count: number;
  scans_count: number;
  scans_per_month_count?: number;
  scans_per_day_count?: number;
  scheduled_scans_count: number;
  findings_count: number;
}

export interface PlatformOrganization {
  id: string;
  name: string;
  slug: string;
  is_personal?: boolean;
  workspace_type?: 'PERSONAL' | 'ORGANIZATION' | string;
  owner?: PlatformOrganizationOwner | null;
  owner_id?: string | null;
  owner_email?: string;
  is_active: boolean;
  is_archived?: boolean;
  archived_at?: string | null;
  status?: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED' | string;
  plan: 'FREE' | 'PRO' | 'TEAM' | 'ENTERPRISE' | string;
  plan_id?: string;
  plan_name?: string;
  created_at: string;
  updated_at?: string;
  members_count: number;
}

export interface PlatformOrganizationDetail extends PlatformOrganization {
  members: PlatformOrganizationMember[];
  usage?: PlatformOrganizationUsage;
  limits?: PlatformOrganizationLimits;
}

export interface PlatformOrgListParams {
  search?: string;
  status?: 'active' | 'suspended' | 'archived' | string;
  plan?: string;
  type?: 'all' | 'organization' | 'personal' | string;
  limit?: number;
  offset?: number;
}

export interface UpdateOrganizationStatusPayload {
  is_active: boolean;
  reason?: string;
}

export interface UpdateOrganizationPlanPayload {
  plan?: 'FREE' | 'PRO' | 'TEAM' | 'ENTERPRISE' | string;
  plan_id?: string;
  reason?: string;
}

export interface UpdateOrganizationQuotasPayload {
  max_members?: number | null;
  max_targets?: number | null;
  max_scans_per_month?: number | null;
  clear_max_members?: boolean;
  clear_max_targets?: boolean;
  clear_max_scans_per_month?: boolean;
  reason?: string;
}

export interface TransferOrganizationOwnershipPayload {
  new_owner_id?: string;
  email?: string;
  reason?: string;
}

export interface ArchiveOrganizationPayload {
  reason?: string;
}

export interface RestoreOrganizationPayload {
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
  name?: string;
  display_name: string;
  category: string;
  description?: string | null;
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
  seat_limit: number | null;
  max_seats?: number | null;
  max_targets: number | null;
  max_scans_per_month: number | null;
  max_scans_per_day: number | null;
  entitlements: PlatformEntitlement[];
  active_org_count?: number;
  organizations_count?: number;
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
  seat_limit?: number | null;
  max_targets?: number | null;
  max_scans_per_month?: number | null;
  max_scans_per_day?: number | null;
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
  seat_limit?: number | null;
  max_targets?: number | null;
  max_scans_per_month?: number | null;
  max_scans_per_day?: number | null;
  clear_seat_limit?: boolean;
  clear_max_targets?: boolean;
  clear_max_scans_per_month?: boolean;
  clear_max_scans_per_day?: boolean;
  is_default?: boolean;
  is_active?: boolean;
  reason?: string;
}

export interface UpdatePlanStatusPayload {
  is_active: boolean;
  reason?: string;
  replacement_default_plan_id?: string;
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
  user_id?: string | null;
  actor_id?: string | null;
  user_email?: string | null;
  actor_email?: string | null;
  org_id?: string | null;
  organization_id?: string | null;
  client_ip?: string | null;
  ip_address?: string | null;
  request_id?: string | null;
  method?: string | null;
  path?: string | null;
  status_code?: number | null;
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
  request_id?: string;
  scan_id?: string;
  limit?: number;
  offset?: number;
}

export interface PlatformAuditLogStats {
  total_events: number;
  critical_count: number;
  critical_count_24h: number;
  unique_actors: number;
  recent_24h_count: number;
  severity_breakdown: Record<string, number>;
  category_breakdown: Record<string, number>;
  timestamp: string;
}

export interface PlatformSystemLogItem {
  timestamp: string | null;
  level: string;
  logger: string;
  message: string;
  request_id?: string | null;
  scan_id?: string | null;
  user_id?: string | null;
  org_id?: string | null;
  raw_line: string;
}

export interface PlatformSystemLogResponse {
  items: PlatformSystemLogItem[];
  total_scanned: number;
  returned_count: number;
  file_size_bytes: number;
  log_path: string;
  available_loggers: string[];
}

export interface PlatformSystemLogParams {
  limit?: number;
  level?: string;
  logger_name?: string;
  search?: string;
  request_id?: string;
  scan_id?: string;
}

export interface LoggerLevelItem {
  name: string;
  level: string;
  configured_level: string;
}


// ─── Platform Cluster Scans (FE-V2-ADMIN-PARITY-1) ────────────────────────────

export interface PlatformScanItem {
  id: string;
  user_id: string;
  org_id?: string | null;
  target: string;
  status: string;
  tools: string[];
  preset?: string | null;
  findings_count: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string | null;
  duration_seconds?: number | null;
}

export interface PlatformScanListParams {
  search?: string;
  status?: string;
  org_id?: string;
  user_id?: string;
  limit?: number;
  offset?: number;
}

// ─── Platform Scheduled Scans (FE-V2-ADMIN-PARITY-1) ──────────────────────────

export interface PlatformScheduledScanItem {
  id: string;
  user_id: string;
  org_id: string;
  created_by?: string | null;
  label?: string | null;
  target?: string | null;
  targets?: string[] | null;
  target_count?: number | null;
  target_group_id?: string | null;
  target_group_name?: string | null;
  tools?: string[];
  tool?: string; // backwards compatibility fallback
  options?: Record<string, any> | null;
  cron_expression: string;
  preset_key?: string | null;
  timezone?: string | null;
  is_active: boolean;
  run_count?: number;
  last_scan_id?: string | null;
  last_bulk_scan_id?: string | null;
  scheduled_execution_id?: string | null;
  notify_on_complete?: boolean;
  notify_on_failure?: boolean;
  recipient_emails?: string[];
  next_run_at: string | null;
  last_run_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface SchedulerBeatHealth {
  status: 'HEALTHY' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN' | string;
  healthy: boolean;
  message: string;
  last_heartbeat_at: string | null;
  seconds_since_last_heartbeat: number | null;
  last_fired_count: number;
  last_skipped_count: number;
  last_due_count: number;
  last_tick_duration_ms: number;
  total_ticks: number;
}

export interface PlatformScheduledScanStats {
  total_schedules: number;
  active_schedules: number;
  paused_schedules: number;
  overdue_schedules: number;
  upcoming_next_hour: number;
  upcoming_next_24h: number;
  bulk_schedules: number;
  single_schedules: number;
  server_time_utc: string;
  beat_health?: SchedulerBeatHealth;
}

export interface ClearLocksResult {
  cleared_count: number;
  message: string;
  cleared_at: string;
}

export interface FastForwardOverdueResult {
  synchronized_count: number;
  schedule_ids: string[];
  message: string;
  synchronized_at: string;
}

export interface MaintenanceTaskResult {
  task_id: string;
  message: string;
  triggered_at: string;
}

export interface SchedulerSLAMetrics {
  target_sla_seconds: number;
  compliance_rate: number;
  avg_drift_seconds: number;
  p95_drift_seconds: number;
  total_evaluated: number;
  on_time_count: number;
  lagging_count: number;
  window_hours: number;
}

export interface SchedulerTimelineHour {
  hour_utc: string;
  hour_label: string;
  relative_hour: number;
  scan_count: number;
  target_count: number;
  density: 'optimal' | 'moderate' | 'heavy' | 'critical';
}

export interface SchedulerConsecutiveFailure {
  schedule_id: string;
  target: string;
  targets: string[];
  org_id?: string | null;
  user_id?: string | null;
  failure_count: number;
  last_error: string;
  last_failed_at?: string | null;
  tools: string[];
}

export interface SchedulerAnalyticsResponse {
  sla: SchedulerSLAMetrics;
  timeline_24h: SchedulerTimelineHour[];
  consecutive_failures: SchedulerConsecutiveFailure[];
  server_time_utc: string;
}

export interface SchedulerRuntimeConfig {
  emergency_dispatch_paused: boolean;
  pause_reason?: string | null;
  paused_at?: string | null;
  paused_by?: string | null;
  jitter_enabled: boolean;
  jitter_max_seconds: number;
  jitter_overdue_threshold_seconds: number;
  fair_share_enabled: boolean;
  tier_concurrency_free: number;
  tier_concurrency_pro: number;
  tier_concurrency_enterprise: number;
  tenant_concurrency_default?: number;
  concurrency_deferred_retry_seconds?: number;
  concurrency_max_deferred_retries?: number;
  dispatch_batch_size: number;
  updated_at?: string | null;
  updated_by?: string | null;
}

export interface PlatformScheduledScanHistoryItem {
  scan_id: string;
  is_bulk: boolean;
  status: string;
  target: string;
  total_targets: number;
  completed_targets: number;
  failed_targets: number;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  findings_count: number;
  severity_summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  created_at: string | null;
}

export interface PlatformScheduledScanListParams {
  search?: string;
  is_active?: boolean;
  org_id?: string;
  user_id?: string;
  limit?: number;
  offset?: number;
}

export interface UpdateScheduledScanStatusPayload {
  is_active: boolean;
  reason?: string;
}

// ─── Platform Severity Rules (FE-V2-ADMIN-PARITY-1) ───────────────────────────

export interface PlatformSeverityRule {
  id: string;
  name: string;
  priority: number;
  condition_field: 'title' | 'tool' | 'cwe_id' | 'owasp_category' | 'all' | string;
  condition_operator: 'contains' | 'equals' | 'starts_with' | string;
  condition_value: string;
  new_severity: 'critical' | 'high' | 'medium' | 'low' | 'info' | string;
  tag_cwe_id?: string | null;
  tag_owasp_category?: string | null;
  is_active: boolean;
  created_by?: string | null;
  created_at: string;
}

export interface PlatformSeverityRuleListParams {
  search?: string;
  is_active?: boolean;
  limit?: number;
  offset?: number;
}

export interface CreateSeverityRulePayload {
  name: string;
  priority?: number;
  condition_field: string;
  condition_operator: string;
  condition_value: string;
  new_severity: string;
  tag_cwe_id?: string | null;
  tag_owasp_category?: string | null;
  is_active?: boolean;
}

export interface UpdateSeverityRulePayload {
  name?: string;
  priority?: number;
  condition_field?: string;
  condition_operator?: string;
  condition_value?: string;
  new_severity?: string;
  tag_cwe_id?: string | null;
  tag_owasp_category?: string | null;
  is_active?: boolean;
}

export interface ApplySeverityRulesResult {
  scan_id: string;
  org_id?: string;
  applied: number;
  cleared: number;
  total: number;
}

// ─── Platform Privacy & Data Subject Requests (FE-V2-ADMIN-PARITY-1) ─────────

export interface PlatformPrivacyRequestItem {
  id: string;
  user_id: string;
  email: string;
  request_type: 'export' | 'delete' | 'correct' | 'withdraw' | string;
  status: 'pending' | 'processing' | 'completed' | 'rejected' | string;
  notes?: string | null;
  admin_notes?: string | null;
  resolved_by?: string | null;
  deletion_scheduled_at?: string | null;
  due_at?: string | null;
  days_remaining?: number;
  is_overdue?: boolean;
  created_at: string;
  completed_at?: string | null;
}

export interface PlatformPrivacyRequestListParams {
  search?: string;
  status?: string;
  request_type?: string;
  user_id?: string;
  overdue_only?: boolean;
  limit?: number;
  offset?: number;
}

export interface UpdatePrivacyRequestPayload {
  status?: 'pending' | 'processing' | 'completed' | 'rejected' | string;
  admin_notes?: string;
}

export interface PlatformPrivacyStats {
  total_consents: number;
  active_consents: number;
  withdrawals: number;
  total_requests: number;
  pending_requests: number;
  processing_requests: number;
  completed_requests: number;
  overdue_requests: number;
}

// ─── Platform Billing & Transactions ──────────────────────────────────────────

export interface PlatformBillingMetrics {
  total_transactions: number;
  total_volume_inr: number;
  total_volume_usd?: number;
  estimated_mrr_inr: number;
  estimated_mrr_usd?: number;
  currency_breakdown?: Record<string, { count: number; volume: number; currency: string }>;
  active_paying_organizations: number;
  pro_tier_subscribers: number;
  enterprise_tier_subscribers: number;
}

export interface PlatformBillingTransaction {
  id: string;
  payment_id: string;
  order_id?: string;
  plan_id: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  receipt?: string;
  identity_id?: string;
  user_email: string;
  user_name: string;
  org_id?: string;
  org_name: string;
  created_at: string;
}

export interface PlatformBillingTransactionListParams {
  limit?: number;
  offset?: number;
  search?: string;
  status?: string;
  plan_id?: string;
}

export interface PlatformBillingLog {
  id: number;
  action: string;
  level: string;
  message: string;
  user_id?: string;
  user_email?: string;
  user_name?: string;
  org_id?: string;
  org_name?: string;
  ip_address?: string;
  detail?: Record<string, unknown>;
  created_at: string;
}

// ─── Platform Announcements & Broadcasts ──────────────────────────────────────

export type AnnouncementSeverity = 'info' | 'maintenance' | 'security' | 'update';
export type AnnouncementTargetType = 'ALL_USERS' | 'SPECIFIC_USERS' | 'ROLE_ADMINS' | 'ROLE_USERS' | 'EXTERNAL_EMAILS';
export type AnnouncementStatus = 'DRAFT' | 'QUEUED' | 'SENDING' | 'SENT' | 'FAILED' | 'PARTIALLY_SENT';

export interface PlatformAnnouncement {
  id: string;
  title: string;
  subject?: string;
  body: string;
  severity: AnnouncementSeverity;
  target_type: AnnouncementTargetType | string;
  target_user_ids: string[];
  external_emails?: string[];
  send_email: boolean;
  send_in_app: boolean;
  cta_label?: string | null;
  cta_url?: string | null;
  status: AnnouncementStatus | string;
  recipients_count: number;
  emails_sent_count: number;
  emails_failed_count: number;
  inapp_sent_count: number;
  error_message?: string | null;
  created_by_user_id: string;
  created_by_email?: string | null;
  meta?: Record<string, unknown>;
  created_at: string;
  sent_at?: string | null;
  updated_at?: string | null;
}

export interface PlatformAnnouncementListParams {
  limit?: number;
  offset?: number;
  search?: string;
  status?: string;
}

export interface PromoTemplateSummary {
  id: string;
  name: string;
  description: string;
  default_subject: string;
  themes: ('light' | 'dark')[];
}

export interface SendTestAnnouncementPayload {
  test_email?: string;
  title: string;
  body: string;
  severity?: AnnouncementSeverity;
  cta_label?: string;
  cta_url?: string;
  template_id?: string;
  template_theme?: 'light' | 'dark';
}

export interface CreateAnnouncementPayload {
  title: string;
  body: string;
  severity?: AnnouncementSeverity;
  target_type?: AnnouncementTargetType | string;
  target_user_ids?: string[];
  external_emails?: string[];
  send_email?: boolean;
  send_in_app?: boolean;
  cta_label?: string;
  cta_url?: string;
  template_id?: string;
  template_theme?: 'light' | 'dark';
}

export interface AnnouncementPreviewPayload {
  title: string;
  body: string;
  severity?: AnnouncementSeverity;
  cta_label?: string;
  cta_url?: string;
  template_id?: string;
  template_theme?: 'light' | 'dark';
}

export interface AnnouncementPreviewResult {
  subject: string;
  html: string;
  in_app: {
    type: string;
    title: string;
    body: string;
    severity: string;
    cta_label?: string;
    cta_url?: string;
  };
}

export interface RecipientsSummaryResult {
  target_type: string;
  matched_recipients_count: number;
  internal_recipients_count?: number;
  valid_external_count?: number;
  suppressed_external_count?: number;
  invalid_external_count?: number;
  duplicate_external_count?: number;
  total_active_users: number;
  total_platform_users: number;
}

// ─── Platform Contact Inquiries ──────────────────────────────────────────

export type InquiryStatus = 'NEW' | 'IN_REVIEW' | 'CONTACTED' | 'CLOSED';

export interface PlatformContactInquiry {
  id: string;
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  service?: string | null;
  target?: string | null;
  message: string;
  consent: boolean;
  status: InquiryStatus;
  ip_address?: string | null;
  user_agent?: string | null;
  email_sent: boolean;
  email_error?: string | null;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformInquiryKPIs {
  total: number;
  new: number;
  in_review: number;
  contacted: number;
  closed: number;
}

export interface PlatformInquiryListParams {
  status?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface UpdatePlatformInquiryPayload {
  status?: InquiryStatus;
  admin_notes?: string;
}

// ─── Platform Firmware & IoT Lab ─────────────────────────────────────────

export interface PlatformFirmwareOverview {
  total_assets: number;
  total_audits: number;
  active_audits: number;
  completed_audits: number;
  failed_audits: number;
  cancelled_audits: number;
  distinct_orgs: number;
  average_risk_score: number;
  average_security_score: number;
  grade_distribution: Record<string, number>;
  total_findings: number;
  total_secrets: number;
  total_shadow_hashes: number;
  total_private_keys: number;
  total_cves: number;
  total_sbom_packages: number;
  storage: {
    storage_path: string;
    storage_size_bytes: number;
    workspace_path: string;
    workspace_size_bytes: number;
    total_disk_bytes: number;
    db_recorded_bytes: number;
  };
}

export interface PlatformFirmwareAuditItem {
  id: string;
  asset_id: string;
  asset_filename: string;
  asset_vendor?: string | null;
  asset_model?: string | null;
  org_id: string;
  user_id: string;
  profile: string;
  status: 'pending' | 'extracting' | 'analyzing' | 'completed' | 'failed' | 'cancelled' | string;
  progress_percentage: number;
  current_stage: string;
  risk_score: number;
  security_score: number;
  security_grade: string;
  total_findings: number;
  critical_findings: number;
  secrets_count: number;
  total_cves: number;
  duration_seconds: number;
  error_message?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
}

export interface PlatformFirmwareAuditListParams {
  search?: string;
  status?: string;
  org_id?: string;
  profile?: string;
  limit?: number;
  offset?: number;
}

export interface PlatformFirmwareAssetItem {
  id: string;
  org_id: string;
  user_id: string;
  filename: string;
  original_filename: string;
  vendor?: string | null;
  device_model?: string | null;
  version?: string | null;
  architecture?: string | null;
  endianness?: string | null;
  file_size: number;
  sha256: string;
  md5?: string | null;
  magic_type?: string | null;
  storage_path: string;
  blob_exists: boolean;
  last_audit_id?: string | null;
  last_risk_score?: number | null;
  last_security_score?: number | null;
  last_security_grade?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformFirmwareAssetListParams {
  search?: string;
  org_id?: string;
  architecture?: string;
  vendor?: string;
  limit?: number;
  offset?: number;
}

export interface PlatformFirmwareFindingItem {
  id: string;
  audit_id: string;
  asset_id: string;
  org_id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info' | string;
  category: string;
  cwe?: string | null;
  cvss?: number | null;
  file_path?: string | null;
  line_number?: number | null;
  evidence_snippet?: string | null;
  created_at: string;
}

export interface PlatformFirmwareFindingListParams {
  search?: string;
  severity?: string;
  category?: string;
  org_id?: string;
  limit?: number;
  offset?: number;
}

export interface PlatformFirmwareSBOMItem {
  id: string;
  audit_id: string;
  org_id: string;
  package_name: string;
  version?: string | null;
  package_type?: string | null;
  license?: string | null;
  purl?: string | null;
  cve_count: number;
  cve_list: Array<{ cve_id: string; severity: string; cvss?: number }>;
  created_at: string;
}

export interface PlatformFirmwareSBOMListParams {
  search?: string;
  package_type?: string;
  has_cves?: boolean;
  limit?: number;
  offset?: number;
}

export interface PlatformFirmwareSystemStatus {
  extractors: {
    available: string[];
    missing: string[];
    tools_count: number;
    all_ready: boolean;
  };
  storage: {
    storage_root: string;
    storage_root_exists: boolean;
    storage_used_bytes: number;
    workspace_root: string;
    workspace_root_exists: boolean;
    workspace_used_bytes: number;
    volume_free_bytes: number;
    volume_total_bytes: number;
  };
  retention_policy: {
    workspace_ttl_hours: number;
    binary_retention_days: number;
    auto_purge_binary_on_complete: boolean;
  };
}

export interface PlatformFirmwareJanitorResult {
  status: string;
  reaped_stale_audits_count: number;
  purged_workspaces_count: number;
  expired_audits_evaluated: number;
  purged_binary_blobs_count: number;
  evaluated_assets_count: number;
  purged_orphans_count: number;
  purged_orphaned_blobs_count: number;
  cleaned_upload_sessions: number;
  errors: string[];
  timestamp: string;
}



// ─── LLM Observability ───────────────────────────────────────────────────────

export type LlmBucket = 'hour' | 'day';
export type LlmSpanStatus = 'ok' | 'error';
export type LlmCostStatus = 'priced' | 'unpriced';
export type LlmSpanSortBy =
  | 'started_at'
  | 'feature'
  | 'operation_type'
  | 'model'
  | 'provider'
  | 'total_tokens'
  | 'estimated_cost_usd'
  | 'latency_ms'
  | 'status';
export type LlmSortDir = 'asc' | 'desc';

export interface LlmObservabilityParams {
  from?: string;
  to?: string;
  bucket?: LlmBucket;
  model?: string;
  provider?: string;
  feature?: string;
  status?: LlmSpanStatus;
  operation_type?: string;
  cost_status?: LlmCostStatus;
  min_cost?: number;
  max_cost?: number;
  min_total_tokens?: number;
  max_total_tokens?: number;
  min_input_tokens?: number;
  max_input_tokens?: number;
  min_output_tokens?: number;
  max_output_tokens?: number;
  min_latency_ms?: number;
  max_latency_ms?: number;
  search?: string;
  sort_by?: LlmSpanSortBy;
  sort_dir?: LlmSortDir;
  limit?: number;
  offset?: number;
}

export interface LlmSummary {
  total_calls: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  /** Sum over priced calls only; null when every call in the range is unpriced. */
  estimated_cost_usd: number | null;
  unpriced_calls: number;
  error_calls: number;
  /** Ratio 0–1. */
  error_rate: number;
  avg_latency_ms: number;
  p95_latency_ms: number;
  active_models: number;
}

export interface LlmTimeseriesBucket {
  bucket_start: string;
  calls: number;
  errors: number;
  input_tokens: number;
  output_tokens: number;
  cost_usd: number | null;
  unpriced_calls?: number;
}

export interface LlmTimeseries {
  buckets: LlmTimeseriesBucket[];
}

export interface LlmModelUsage {
  model: string;
  provider: string;
  calls: number;
  cost_usd: number | null;
  unpriced_calls?: number;
  input_tokens: number;
  output_tokens: number;
}

export interface LlmFeatureUsage {
  feature: string;
  calls: number;
  cost_usd: number | null;
  unpriced_calls?: number;
}

export interface LlmSpan {
  id: string;
  trace_id: string;
  span_id: string;
  parent_span_id: string | null;
  started_at: string;
  ended_at: string;
  feature: string;
  operation_type: string;
  provider: string;
  model: string;
  status: LlmSpanStatus;
  error_type: string | null;
  error_message: string | null;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  tokens_estimated: boolean;
  /** null when the call is unpriced. */
  estimated_cost_usd: number | null;
  cost_status: LlmCostStatus;
  latency_ms: number;
  attempt: number;
  /** Not in the base contract; rendered by the trace drawer only when present. */
  org_id?: string | null;
  scan_id?: string | null;
}

export interface LlmSpansPage {
  items: LlmSpan[];
  total: number;
  limit: number;
  offset: number;
}

/** That a span has a stored prompt/response, and until when. Never any content. */
export interface LlmPayloadMeta {
  span_id: string;
  expires_at: string;
}

export interface LlmTrace {
  trace_id: string;
  spans: LlmSpan[];
  /** Prompt/response capture is switched on (for any feature). Absent on older servers = off. */
  payload_capture_enabled?: boolean;
  payloads?: LlmPayloadMeta[];
}

export type LlmPayloadRole = 'system' | 'user' | 'assistant' | 'tool' | 'other';

export interface LlmPayloadMessage {
  role: LlmPayloadRole;
  content: string;
}

/** How a call was made. Numbers, a short stop reason and opaque ids; never content. */
export interface LlmCallOptions {
  temperature?: number | null;
  max_tokens?: number | null;
  stop_reason?: string | null;
  org_id?: string | null;
  user_id?: string | null;
  scan_id?: string | null;
}

/** Stored prompt and response of one span. Secret values are already [REDACTED] by the server. */
export interface LlmPayloadReveal {
  trace_id: string;
  span_id: string;
  feature: string;
  messages: LlmPayloadMessage[];
  prompt_chars: number | null;
  prompt_truncated: boolean;
  prompt_omitted_messages: number;
  response: string | null;
  response_chars: number | null;
  response_truncated: boolean;
  /** null (or absent on an older server) for calls stored before call options were captured. */
  call_options?: LlmCallOptions | null;
  /** Host only. */
  target: string | null;
  /** Host + path only. */
  url: string | null;
  created_at: string;
  expires_at: string;
}
