// Path: src/features/scheduled-scans/types.ts
// Authoritative V2 Scheduled Scans TypeScript definitions (FE-V2-SCHEDULED-SCANS-2)

export type ScheduledScanExecutionStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export interface SeveritySummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
}

export interface ActiveExecutionInfo {
  type: 'bulk' | 'single';
  id: string;
  status: string;
  progress_percent: number;
  started_at: string | null;
}

export interface ScheduledScanV2 {
  id: string;
  org_id: string;
  org_name?: string | null;
  is_personal?: boolean;
  org_mismatch?: boolean;
  user_id: string;
  label: string | null;
  target: string | null;
  targets?: string[] | null;
  target_count?: number | null;
  target_group_id: string | null;
  target_group_name?: string | null;
  tools: string[];
  options: Record<string, unknown> | null;
  preset_key: string | null;
  cron_expression: string;
  cron_description: string | null;
  timezone: string;
  is_active: boolean;
  notify_on_complete: boolean;
  notify_on_failure: boolean;
  recipient_emails?: string[] | null;
  alert_on_critical_ports?: boolean;
  min_alert_severity?: 'critical' | 'high' | 'medium' | 'low' | 'all' | null;
  suppress_clean_scans?: boolean;
  attach_pdf_report?: boolean;
  alert_on_changes_only?: boolean;
  next_run_at: string | null;
  last_run_at: string | null;
  last_scan_id: string | null;
  last_bulk_scan_id?: string | null;
  active_execution?: ActiveExecutionInfo | null;
  upcoming_runs?: string[];
  run_count: number;
  created_at: string | null;
  updated_at: string | null;
}

// Alias for backward-compatibility with UI components
export type ScheduledScan = ScheduledScanV2;

export interface DriftSummary {
  has_changes: boolean;
  new_ports_count: number;
  closed_ports_count: number;
  new_findings_count: number;
  resolved_findings_count: number;
  persistent_findings_count: number;
  previous_scan_id: string | null;
  is_baseline: boolean;
}

export interface AlertOutcome {
  alert_dispatched: boolean;
  suppression_reason: string | null;
  is_alert: boolean;
  high_risk_count?: number;
  vulnerable_count?: number;
  clean_count?: number;
}

export interface ScheduledScanHistoryItemV2 {
  scan_id: string;
  schedule_id?: string;
  status: ScheduledScanExecutionStatus;
  target: string;
  is_bulk?: boolean;
  total_targets?: number;
  completed_targets?: number;
  failed_targets?: number;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  findings_count: number;
  severity_summary: SeveritySummary;
  tool_statuses?: Record<string, string> | null;
  drift_summary?: DriftSummary | null;
  alert_outcome?: AlertOutcome | null;
  created_at?: string | null;
}

export type HistoryItem = ScheduledScanHistoryItemV2;

export interface ScheduledScanPresetV2 {
  key: string;
  label: string;
  cron: string;
  description: string;
}

export interface CreateScheduledScanPayload {
  label?: string | null;
  target?: string | null;
  targets?: string[] | null;
  target_group_id?: string | null;
  tools: string[];
  options?: Record<string, unknown> | null;
  preset_key?: string | null;
  cron_expression: string;
  timezone?: string;
  notify_on_complete?: boolean;
  notify_on_failure?: boolean;
  recipient_emails?: string[] | null;
  alert_on_critical_ports?: boolean;
  min_alert_severity?: 'critical' | 'high' | 'medium' | 'low' | 'all' | null;
  suppress_clean_scans?: boolean;
  attach_pdf_report?: boolean;
  alert_on_changes_only?: boolean;
}

export interface UpdateScheduledScanPayload {
  label?: string | null;
  target?: string | null;
  targets?: string[] | null;
  target_group_id?: string | null;
  tools?: string[];
  options?: Record<string, unknown> | null;
  preset_key?: string | null;
  cron_expression?: string;
  timezone?: string;
  notify_on_complete?: boolean;
  notify_on_failure?: boolean;
  recipient_emails?: string[] | null;
  alert_on_critical_ports?: boolean;
  min_alert_severity?: 'critical' | 'high' | 'medium' | 'low' | 'all' | null;
  suppress_clean_scans?: boolean;
  attach_pdf_report?: boolean;
  alert_on_changes_only?: boolean;
}

export interface ScheduledScanListParams {
  limit?: number;
  offset?: number;
  is_active?: boolean;
  search?: string;
  /** Restrict to schedules applicable to this target (or group) id. */
  target_id?: string;
}

export interface ScheduledScanRunNowResponse {
  scheduled_scan_id: string;
  scan_id: string;
  status: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}
