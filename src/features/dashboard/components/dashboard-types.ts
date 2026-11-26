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

// ─── Score helpers ──────────────────────────────────────────────────────────

/** Whole numbers stay whole, everything else shows one decimal. */
export const fmtScore = (v: number): string => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};

/** Signed delta with one decimal ("+1.0", "−2.5", "0.0"). */
export const fmtDelta = (d: number): string => `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d).toFixed(1)}`;

export const DELTA_LABEL = (delta: number): string => (delta > 0 ? 'Up' : delta < 0 ? 'Down' : 'Stable');

/** One real point on the trend chart. `live` marks today's current score (not yet a recorded snapshot). */
export interface SeriesPoint {
  score: number;
  /** Epoch ms. */
  t:     number;
  live?: boolean;
}

/** A gap wider than this between two real points is drawn dashed and both ends are dated. */
export const SERIES_GAP_MS = 2 * 86_400_000;

const dayKey = (ms: number): string => new Date(ms).toDateString();

/**
 * Real score series: valid recorded points (oldest first) plus a live "today"
 * point from the current dashboard score. The live point is skipped when today
 * already has a recorded snapshot. Nothing is estimated or back-filled.
 */
export function buildScoreSeries(history: ScorePoint[], liveScore: number | null, now = Date.now()): SeriesPoint[] {
  const series: SeriesPoint[] = history
    .map((p) => ({ score: p.score, t: Date.parse(p.recorded_at) }))
    .filter((p) => Number.isFinite(p.score) && Number.isFinite(p.t));
  if (liveScore != null && !series.some((p) => dayKey(p.t) === dayKey(now))) {
    series.push({ score: liveScore, t: now, live: true });
  }
  return series.sort((a, b) => a.t - b.t);
}

/** First → last movement across real points (needs ≥ 2). */
export function trendDelta(series: { score: number }[]): { first: number; last: number; delta: number } | null {
  if (series.length < 2) return null;
  const first = series[0].score;
  const last = series[series.length - 1].score;
  return { first, last, delta: Math.round((last - first) * 10) / 10 };
}

/** Smooth cubic path through [x, y] points (horizontal-tangent curves). */
export function smoothPath(p: [number, number][]): string {
  if (p.length === 0) return '';
  return (
    `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}` +
    p
      .slice(1)
      .map((q, i) => {
        const a = p[i];
        const m = (a[0] + q[0]) / 2;
        return ` C${m.toFixed(1)},${a[1].toFixed(1)} ${m.toFixed(1)},${q[1].toFixed(1)} ${q[0].toFixed(1)},${q[1].toFixed(1)}`;
      })
      .join('')
  );
}
