/**
 * src/features/reports/types.ts
 *
 * Strongly typed definitions for Pentoolkit V2 Asynchronous Reporting Pipeline (FE-V2-REPORTS-1).
 * Strictly mirrors backend schemas and lifecycle states in ptk-backend/app/api/v2/scans/reports.py.
 */

export type ReportStatus = 'QUEUED' | 'RUNNING' | 'READY' | 'FAILED' | 'BLOCKED';

export type ReportFormat = 'html' | 'pdf' | 'csv' | 'json' | 'docx';

export interface GenerateReportData {
  scan_id: string;
  job_id: string;
  status: ReportStatus;
  format: ReportFormat;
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
}

export interface ScanReportData {
  scan_id: string;
  target: string;
  tools: string[];
  status: string;
  findings_count: number;
  created_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  report_generated_at?: string | null;
  has_report?: boolean;
  report_url?: string | null;
  ai_insights?: unknown | null;
  severity_counts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  findings_by_tool: Record<string, ReportFinding[]>;
  findings: ReportFinding[];
  tool_raw_outputs?: Record<string, string>;
}
