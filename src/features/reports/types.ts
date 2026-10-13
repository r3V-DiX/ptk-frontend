/**
 * src/features/reports/types.ts
 *
 * Strongly typed definitions for Pentoolkit V2 Asynchronous Reporting Pipeline (FE-V2-REPORTS-1).
 * Strictly mirrors backend schemas and lifecycle states in ptk-backend/app/api/v2/scans/reports.py.
 */

export type ReportStatus = 'QUEUED' | 'RUNNING' | 'READY' | 'FAILED' | 'BLOCKED';

export type ReportFormat = 'html' | 'pdf' | 'csv' | 'json' | 'docx';

export type ReportTemplate = 'technical_v2' | 'technical' | 'executive_summary' | 'compliance';

export type ReportSeverityFilter = 'all' | 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface GenerateReportOptions {
  template?: ReportTemplate | string;
  min_severity?: ReportSeverityFilter | string;
  include_evidence?: boolean;
  include_exec_summary?: boolean;
  include_remediation?: boolean;
  client_name?: string;
  force?: boolean;
}

export interface GenerateReportData {
  scan_id: string;
  job_id: string;
  status: ReportStatus;
  format: ReportFormat;
  template?: string;
  report_url?: string | null;
  is_reused?: boolean;
  generated_at?: string | null;
}

export interface GenerateReportResponse {
  data: GenerateReportData;
  message?: string;
  request_id?: string;
}

export interface ReportStatusData {
  scan_id: string;
  job_id?: string | null;
  status: ReportStatus | 'NONE';
  has_report: boolean;
  report_url?: string | null;
  report_generated_at?: string | null;
  findings_modified_after_report?: boolean;
}

export interface ReportStatusResponse {
  data: ReportStatusData;
  request_id?: string;
}

export interface ReportFinding {
  id: string;
  tool: string;
  severity: string;
  title: string;
  description?: string | null;
  evidence?: string | null;
  status: string;
  notes?: string | null;
  is_false_positive?: boolean;
  created_at?: string | null;
  remediation?: string | null;
  cvss_score?: number | null;
  cvss_vector?: string | null;
  cwe_id?: string | null;
  owasp_category?: string | null;
  cve_ids?: string[];
  occurrence_count?: number;
  first_seen?: string | null;
  last_seen?: string | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// V2 REPORTS LIST + SUMMARY (Chunk 2A/2B backend — GET /api/v2/reports,
// GET /api/v2/reports/summary). Field names are kept snake_case to mirror
// the backend response verbatim, matching this file's existing convention
// (GenerateReportData, ReportStatusData, etc. do the same) — no camelCase
// aliasing layer exists in this service, so none is introduced here either.
// ─────────────────────────────────────────────────────────────────────────────

/** One logical report's source, per the backend's Chunk 2A classification.
 * Bulk-scan reports are intentionally not representable here yet — the
 * backend rejects `source=bulk_scan` (bulk-report unification is a later,
 * separate chunk). */
export type ReportsSource = 'single_scan' | 'scheduled';

export type ReportsListSort = 'newest' | 'oldest' | 'most_findings';

export type ReportsSummaryRange = '7d' | '30d' | '90d';

/** Shared severity-count shape — reused for both a single report's
 * breakdown (ReportListItem.severity) and the dashboard-wide breakdown
 * (ReportsSummary.severity). Do not create a second near-identical
 * severity interface elsewhere in this feature. */
export interface SeveritySummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
}

/** One Report row's list-safe metadata. Used for both the latest generation
 * attempt (`ReportListItem.report`, any status) and the newest viewable
 * artifact (`ReportListItem.latest_ready_report`, always READY when
 * present) — the backend reuses one Pydantic model for both, so this
 * mirrors that exactly rather than declaring two near-identical types. */
export interface ReportAttempt {
  id: string;
  status: ReportStatus;
  format: ReportFormat;
  created_at?: string | null;
  completed_at?: string | null;
}

export interface ReportTargetInfo {
  display_name: string;
}

/** One item from GET /api/v2/reports — one logical report per Scan, never
 * one row per raw Report generation attempt (a scan can have many). */
export interface ReportListItem {
  scan_id: string;
  latest_status: ReportStatus;
  report: ReportAttempt;
  latest_ready_report: ReportAttempt | null;
  target: ReportTargetInfo;
  source: ReportsSource;
  scan_type: string | null;
  findings_count: number;
  severity: SeveritySummary;
  available_formats: ReportFormat[];
}

/** Mirrors the backend's ApiResponse `meta.pagination` block exactly —
 * no field renaming. */
export interface ReportsListPagination {
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

export interface ReportsListResponse {
  items: ReportListItem[];
  pagination: ReportsListPagination;
}

export interface ReportTrendPoint {
  date: string;
  count: number;
}

export interface TopTargetSummary {
  target: string;
  findings: number;
}

/** GET /api/v2/reports/summary payload. Only `reports_over_time` is scoped
 * by the requested `range` — every other field reflects the org's full
 * READY-report history regardless of range. There is no `compliance_reports`
 * or `avg_report_size` field — the backend does not expose either, and
 * this type must not imply otherwise. */
export interface ReportsSummary {
  total_reports: number;
  generated_this_month: number;
  generated_previous_month: number;
  total_findings: number;
  critical_high: number;
  severity: SeveritySummary;
  reports_over_time: ReportTrendPoint[];
  top_targets: TopTargetSummary[];
}

/** Query state for the (future) Reports table toolbar/filters. Camel-cased
 * here only because this is frontend-local state, not a response type —
 * `listReports()` translates `dateFrom`/`dateTo` to the backend's
 * `date_from`/`date_to` query keys at the request boundary. */
export interface ReportsListQuery {
  limit: number;
  offset: number;
  q?: string;
  status?: ReportStatus;
  format?: ReportFormat;
  source?: ReportsSource;
  dateFrom?: string;
  dateTo?: string;
  sort: ReportsListSort;
}

export const DEFAULT_REPORTS_LIST_QUERY: ReportsListQuery = {
  limit: 20,
  offset: 0,
  sort: 'newest',
};

export const DEFAULT_REPORTS_SUMMARY_RANGE: ReportsSummaryRange = '30d';

export interface ScanReportData {
  scan_id: string;
  target: string;
  tools: string[];
  status: string;
  preset?: string | null;
  scan_mode?: string | null;
  findings_count: number;
  created_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  report_generated_at?: string | null;
  has_report?: boolean;
  report_url?: string | null;
  ai_insights?: unknown | null;
  compliance_insight?: unknown | null;
  severity_counts: SeveritySummary;
  findings_by_tool: Record<string, ReportFinding[]>;
  findings: ReportFinding[];
  tool_raw_outputs?: Record<string, string>;
}
