// src/features/dashboard/components/dashboard-types.ts
// FI-3 shared types for the Executive Security Dashboard.
// ExtendedDashboardData widens the FI-1 DashboardData contract with the
// optional fields the backend dashboard payload carries today (top
// targets, tool usage, scheduled scans, last scan time). All other
// shapes mirror existing API responses — nothing invented here.

import type { DashboardData } from '@/features/dashboard/services/dashboard.service';

// ─── Dashboard payload (backend /api/v2/dashboard) ──────────────────────────

export interface ExtendedDashboardData extends DashboardData {
  scheduled_scans?: { total: number; active: number };
  top_targets?:     { target: string; scan_count: number; total_findings: number }[];
  last_scan_at?:    string | null;
  tool_usage?:      { tool: string; count: number; percent: number }[];
}

// ─── Target list item (backend /api/v2/targets, dashboard use only) ──────────

export interface DashboardTarget {
  id:        string;
  host:      string;
  name?:     string;
  type?:     string;
  is_group:  boolean;
  stats?: {
    score?:              number | null;
    total_scans:         number;
    last_scan_status?:   string | null;
    open_findings?:      number;
    open_findings_critical?: number;
    open_findings_high?: number;
  };
}

// ─── Score history point (backend /api/v2/dashboard/score-history) ──────────

export interface ScorePoint {
  score:       number;
  recorded_at: string;
}

// ─── Activity trend point (from dashboard payload) ──────────────────────────

export interface ActivityPoint {
  date:          string;
  scans:         number;
  vulnerabilities: number;
}

// ─── Recent scan (from dashboard payload recent_scans) ───────────────────────

export type ScanStatus =
  | 'queued' | 'initializing' | 'running' | 'cancelling'
  | 'completed' | 'failed' | 'timeout' | 'cancelled';

export interface RecentScanItem {
  id:                    string;
  target:                string;
  status:                ScanStatus;
  vulnerabilities_found: number;
  started_at:            string;
  completed_at:          string | null;
  duration_seconds:      number | null;
  tools_used:            string[];
  progress?: {
    percent:         number;
    current_tool:    string | null;
    completed_tools: number;
    total_tools:     number;
  };
}

// ─── Scan with report (backend /api/v2/scans, filtered to generated reports) ─

export interface ReportScan {
  id:                  string;
  target:              string;
  status:              string;
  schedule_id:         string | null;
  bulk_scan_id:        string | null;
  findings_count:      number;
  completed_at:        string | null;
  started_at:          string | null;
  report_generated_at: string | null;
  tools:               string[];
}

// ─── Findings feed (backend /api/v2/findings/) ────────────────────────────────

export interface DashboardFinding {
  id:                string;
  title:             string;
  severity:          string;
  tool:              string;
  target:            string;
  scan_id:           string;
  status:            string;
  evidence?:         string | null;
  meta_info?:        Record<string, unknown> | null;
  curl_poc?:         string | null;
  cwe_id?:           string | null;
  owasp_category?:   string | null;
  cvss_score?:       number | null;
  created_at?:       string | null;
  retest_result?:    string | null;
  description?:      string | null;
  is_false_positive?: boolean;
}

// ─── Severity config — single source for label/dot/color/bar tokens ─────────

export interface SeverityCfg {
  key:     'critical' | 'high' | 'medium' | 'low' | 'info';
  label:   string;
  dot:     string;  // token
  color:   string;  // token (bar fill / emphasis)
  text:    string;  // token
  bg:      string;  // token
  border:  string;  // token
}

export const SEVERITY_CFG: SeverityCfg[] = [
  { key: 'critical', label: 'Critical', dot: 'var(--sev-critical-dot)', color: 'var(--sev-critical)',      text: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
  { key: 'high',     label: 'High',     dot: 'var(--sev-high-dot)',     color: 'var(--sev-high)',          text: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)' },
  { key: 'medium',   label: 'Medium',   dot: 'var(--sev-medium-dot)',   color: 'var(--sev-medium)',        text: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)' },
  { key: 'low',      label: 'Low',      dot: 'var(--sev-low-dot)',      color: 'var(--sev-low)',           text: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)' },
  { key: 'info',     label: 'Info',     dot: 'var(--sev-info-dot)',     color: 'var(--sev-info)',          text: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',      border: 'var(--sev-info-border)' },
];

// ─── Derived posture helpers ────────────────────────────────────────────────

export const POSTURE_LABEL = (score: number | null): string =>
  score == null ? 'Not Assessed' :
  score >= 90 ? 'Excellent' : score >= 80 ? 'Good' : score >= 60 ? 'Moderate' : score >= 40 ? 'Poor' : 'Critical';

export const POSTURE_COLOR = (score: number | null): string =>
  score == null ? 'var(--text-muted)' :
  score >= 90 ? 'var(--score-excellent)' : score >= 80 ? 'var(--score-good)' :
  score >= 60 ? 'var(--score-fair)'      : score >= 40 ? 'var(--score-poor)' : 'var(--score-critical)';

export const RISK_LABEL = (score: number | null): string =>
  score == null ? 'Not Assessed' :
  score >= 80 ? 'Low Risk' : score >= 60 ? 'Moderate Risk' : score >= 40 ? 'High Risk' : 'Critical Risk';

export const RISK_COLOR = (score: number | null): string =>
  score == null ? 'var(--text-muted)' :
  score >= 80 ? 'var(--score-excellent)' : score >= 60 ? 'var(--score-fair)' :
  score >= 40 ? 'var(--score-poor)'      : 'var(--score-critical)';

export const TREND_LABEL = (trend?: string): string =>
  trend === 'improving' ? 'Improving' : trend === 'declining' || trend === 'worsening' ? 'Declining' : 'Stable';

export const TREND_COLOR = (trend?: string): string =>
  trend === 'improving' ? 'var(--score-up)' : trend === 'declining' || trend === 'worsening' ? 'var(--score-down)' : 'var(--text-muted)';
