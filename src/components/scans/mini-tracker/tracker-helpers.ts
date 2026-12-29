// Path: src/components/scans/mini-tracker/tracker-helpers.ts
// Pure utility and transformation functions for Mini Scan Tracker

export interface MiniTrackerScan {
  id: string;
  host: string;
  type: string;
  state: 'running' | 'done' | 'failed' | 'cancelled';
  pct: number;
  activity: string;
  elapsed: string;
  rawStatus: string;
  error?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  durationSeconds?: number | null;
  createdAt?: string | null;
}

export type BulkTrackerState = 'running' | 'done' | 'partial' | 'failed' | 'cancelled';
export type TargetRowState = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';

export interface MiniTrackerTarget {
  id: string;
  host: string;
  state: TargetRowState;
}

export interface MiniTrackerBulk {
  kind: 'bulk';
  id: string;
  state: BulkTrackerState;
  rawStatus: string;
  targetCount: number;
  completedTargets: number;
  failedTargets: number;
  tools: string;
  pct: number;
  activity: string;
  elapsed: string;
  error?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt?: string | null;
  pendingTargets: string[];
}

export const MAX_TARGET_ROWS = 50;

export function cleanHost(target: string): string {
  if (!target) return 'target';
  return target
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .trim();
}

export function formatDuration(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const TOOL_NAMES: Record<string, string> = {
  nmap: 'Nmap',
  nuclei: 'Nuclei',
  zap: 'OWASP ZAP',
  subfinder: 'Subfinder',
  ffuf: 'FFUF',
  amass: 'Amass',
  sqlmap: 'SQLMap',
  nikto: 'Nikto',
  wpscan: 'WPScan',
  trivy: 'Trivy',
};

export function getScanType(scan: { preset?: string | null; tools?: string[] }): string {
  const p = (scan.preset || '').toLowerCase();
  if (p === 'quick') return 'Quick Scan';
  if (p === 'recon') return 'Recon Scan';
  if (p === 'vuln') return 'Vulnerability Scan';
  if (p === 'deep') return 'Full Scan';
  if (p === 'adaptive') return 'Adaptive Scan';
  if (scan.tools && scan.tools.length === 1) {
    const tool = scan.tools[0].toLowerCase();
    if (tool === 'nmap') return 'Port Scan';
    if (tool === 'nuclei' || tool === 'zap') return 'Web App Scan';
    if (tool === 'subfinder') return 'Recon Scan';
    const display = TOOL_NAMES[tool] || scan.tools[0];
    return `${display} Scan`;
  }
  if (p === 'custom') return 'Custom Scan';
  return 'Vulnerability Scan';
}

export function mapRawState(status: string): 'running' | 'done' | 'failed' | 'cancelled' {
  const s = (status || '').toLowerCase();
  if (s === 'completed') return 'done';
  if (s === 'failed' || s === 'timeout' || s === 'error') return 'failed';
  if (s === 'cancelled' || s === 'canceled') return 'cancelled';
  return 'running';
}

export function deriveElapsed(
  startedAt?: string | null,
  completedAt?: string | null,
  durationSec?: number | null,
  state?: 'running' | 'done' | 'failed' | 'cancelled'
): string {
  if (durationSec !== undefined && durationSec !== null && durationSec >= 0) {
    return formatDuration(durationSec);
  }
  if (startedAt && completedAt) {
    const diff = Math.max(0, Math.floor((new Date(completedAt).getTime() - new Date(startedAt).getTime()) / 1000));
    return formatDuration(diff);
  }
  if (startedAt && state === 'running') {
    const diff = Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
    return formatDuration(diff);
  }
  return '00:00';
}

export function extractProgressPercent(progress?: unknown): number | undefined {
  if (progress === null || progress === undefined) return undefined;
  if (typeof progress === 'number') return progress;
  if (typeof progress === 'object') {
    const p = progress as { percent?: number; completed_tools?: number; total_tools?: number };
    if (typeof p.percent === 'number') return p.percent;
    if (
      typeof p.completed_tools === 'number' &&
      typeof p.total_tools === 'number' &&
      p.total_tools > 0
    ) {
      return Math.round((p.completed_tools / p.total_tools) * 100);
    }
  }
  return undefined;
}

export function deriveActivity(
  scan: { status?: string; error?: string | null; tool_errors?: Record<string, string> | null; progress?: { current_tool?: string | null } | null; tools?: string[] },
  state: 'running' | 'done' | 'failed' | 'cancelled',
  elapsed: string
): string {
  const s = (scan.status || '').toLowerCase();
  if (state === 'done') {
    return `Completed in ${elapsed}`;
  }
  if (state === 'failed') {
    if (scan.error) return scan.error;
    if (scan.tool_errors && Object.keys(scan.tool_errors).length > 0) {
      const firstErr = Object.values(scan.tool_errors)[0];
      if (firstErr) return String(firstErr);
    }
    return 'Connection timeout or execution error';
  }
  if (state === 'cancelled') {
    return 'Cancelled by user';
  }
  if (s === 'queued') return 'Queued for execution';
  if (s === 'initializing') return 'Initializing scan engine';
  if (s === 'cancelling') return 'Cancelling scan...';

  const currentTool = scan.progress?.current_tool;
  if (currentTool) {
    const display = TOOL_NAMES[currentTool.toLowerCase()] || currentTool;
    return `Testing with ${display}`;
  }
  if (scan.tools && scan.tools.length > 0) {
    const display = TOOL_NAMES[scan.tools[0].toLowerCase()] || scan.tools[0];
    return `Scanning with ${display}`;
  }
  return 'Scanning target...';
}

export function transformScan(scan: {
  id: string;
  target: string;
  preset?: string | null;
  tools?: string[];
  status: string;
  error?: string | null;
  tool_errors?: Record<string, string> | null;
  started_at?: string | null;
  completed_at?: string | null;
  duration_seconds?: number | null;
  created_at?: string | null;
  progress?: { percent?: number; current_tool?: string | null; completed_tools?: number; total_tools?: number } | null;
}): MiniTrackerScan {
  const state = mapRawState(scan.status);
  const elapsed = deriveElapsed(scan.started_at, scan.completed_at, scan.duration_seconds, state);
  const activity = deriveActivity(scan, state, elapsed);

  let pct = 0;
  if (state === 'done') {
    pct = 100;
  } else if (state === 'failed' || state === 'cancelled') {
    pct = extractProgressPercent(scan.progress) ?? (scan.progress?.percent ?? 40);
  } else {
    pct = extractProgressPercent(scan.progress) ?? (scan.status === 'initializing' ? 5 : 20);
  }

  return {
    id: scan.id,
    host: cleanHost(scan.target),
    type: getScanType(scan),
    state,
    pct: Math.min(100, Math.max(0, pct)),
    activity,
    elapsed,
    rawStatus: scan.status,
    error: scan.error,
    startedAt: scan.started_at,
    completedAt: scan.completed_at,
    durationSeconds: scan.duration_seconds,
    createdAt: scan.created_at,
  };
}

export function summarizeTools(tools: string[]): string {
  const names = tools.map((t) => TOOL_NAMES[t.toLowerCase()] || t);
  if (names.length === 0) return 'Bulk scan';
  if (names.length <= 2) return names.join(' · ');
  return `${names[0]} +${names.length - 1}`;
}

export function mapBulkState(
  status: string,
  completed: number,
  failed: number,
  total: number
): BulkTrackerState {
  const s = (status || '').toLowerCase();
  if (s === 'cancelled' || s === 'canceled') return 'cancelled';
  if (s !== 'completed' && s !== 'failed' && s !== 'timeout' && s !== 'error') return 'running';
  if (failed === 0) return s === 'completed' ? 'done' : 'failed';
  if (completed === 0 || failed >= total) return 'failed';
  return 'partial';
}

export function mapChildState(status: string): TargetRowState {
  const s = (status || '').toLowerCase();
  if (s === 'completed') return 'done';
  if (s === 'failed' || s === 'timeout' || s === 'error') return 'failed';
  if (s === 'cancelled' || s === 'canceled') return 'cancelled';
  if (s === 'queued' || s === 'pending') return 'queued';
  return 'running';
}

const TARGET_STATE_ORDER: Record<TargetRowState, number> = {
  running: 0,
  failed: 1,
  queued: 2,
  cancelled: 3,
  done: 4,
};

export function buildTargetRows(
  children: Array<{ id: string; target: string; status: string }>,
  pendingTargets: string[]
): { rows: MiniTrackerTarget[]; total: number } {
  const seen = new Set(children.map((c) => cleanHost(c.target)));
  const rows: MiniTrackerTarget[] = children.map((c) => ({
    id: c.id,
    host: cleanHost(c.target),
    state: mapChildState(c.status),
  }));
  for (const target of pendingTargets) {
    const host = cleanHost(target);
    if (seen.has(host)) continue;
    seen.add(host);
    rows.push({ id: `pending:${host}`, host, state: 'queued' });
  }
  rows.sort((a, b) => TARGET_STATE_ORDER[a.state] - TARGET_STATE_ORDER[b.state]);
  return { rows: rows.slice(0, MAX_TARGET_ROWS), total: rows.length };
}

export function deriveBulkActivity(
  state: BulkTrackerState,
  rawStatus: string,
  completed: number,
  failed: number,
  total: number,
  elapsed: string,
  error?: string | null
): string {
  const finished = completed + failed;
  if (state === 'running') {
    if (rawStatus.toLowerCase() === 'queued') return 'Queued for execution';
    return `${finished} of ${total} targets done`;
  }
  if (state === 'done') return `${total} of ${total} targets completed in ${elapsed}`;
  if (state === 'partial') return `${completed} completed, ${failed} failed of ${total} targets`;
  if (state === 'cancelled') return `Cancelled after ${finished} of ${total} targets`;
  return error || `All ${total} targets failed`;
}

export function transformBulk(bulk: {
  id: string;
  status: string;
  total_targets: number;
  completed_targets: number;
  failed_targets: number;
  progress_percent?: number;
  tools?: string[];
  targets?: string[];
  error?: string | null;
  created_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
}): MiniTrackerBulk {
  const total = Math.max(0, bulk.total_targets || 0);
  const completed = bulk.completed_targets || 0;
  const failed = bulk.failed_targets || 0;
  const state = mapBulkState(bulk.status, completed, failed, total);
  const elapsed = deriveElapsed(
    bulk.started_at,
    bulk.completed_at,
    null,
    state === 'running' ? 'running' : 'done'
  );
  const derivedPct = total > 0 ? Math.round(((completed + failed) / total) * 100) : 0;
  const pct = state === 'done' ? 100 : (bulk.progress_percent ?? derivedPct);

  return {
    kind: 'bulk',
    id: bulk.id,
    state,
    rawStatus: bulk.status,
    targetCount: total,
    completedTargets: completed,
    failedTargets: failed,
    tools: summarizeTools(bulk.tools ?? []),
    pct: Math.min(100, Math.max(0, pct)),
    activity: deriveBulkActivity(state, bulk.status, completed, failed, total, elapsed, bulk.error),
    elapsed,
    error: bulk.error,
    startedAt: bulk.started_at,
    completedAt: bulk.completed_at,
    createdAt: bulk.created_at,
    pendingTargets: (bulk.targets ?? []).slice(0, MAX_TARGET_ROWS * 4),
  };
}

export function keepProgressMonotonic(next: MiniTrackerBulk, prev?: MiniTrackerBulk): MiniTrackerBulk {
  if (!prev || next.state !== 'running' || prev.state !== 'running' || next.pct >= prev.pct) return next;
  return { ...next, pct: prev.pct };
}

export function compareByCreatedDesc(
  a: { createdAt?: string | null },
  b: { createdAt?: string | null }
): number {
  const ta = (a.createdAt ? Date.parse(a.createdAt) : 0) || 0;
  const tb = (b.createdAt ? Date.parse(b.createdAt) : 0) || 0;
  return tb - ta;
}

/** An AI Pentest assessment shown beside scans; built by transformAgentRun (agent-run-helpers.ts). */
export interface MiniTrackerAgentRun {
  kind: 'agent-run';
  id: string;
  host: string;
  state: 'running' | 'done' | 'failed' | 'cancelled';
  rawStatus: string;
  pct: number;
  activity: string;
  elapsed: string;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt?: string | null;
}

export type MiniTrackerItem = MiniTrackerScan | MiniTrackerBulk | MiniTrackerAgentRun;

export function isBulkItem(item: MiniTrackerItem): item is MiniTrackerBulk {
  return 'kind' in item && item.kind === 'bulk';
}

export function isAgentRunItem(item: MiniTrackerItem): item is MiniTrackerAgentRun {
  return 'kind' in item && item.kind === 'agent-run';
}

/** "2 scans running", "1 assessment running" or "3 running" when both kinds are active. Scan-only text is unchanged. */
export function runningLabel(scans: number, assessments: number): string {
  if (assessments === 0) return `${scans} scan${scans === 1 ? '' : 's'} running`;
  if (scans === 0) return `${assessments} assessment${assessments === 1 ? '' : 's'} running`;
  return `${scans + assessments} running`;
}
