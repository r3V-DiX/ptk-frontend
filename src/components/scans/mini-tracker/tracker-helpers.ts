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
}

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
  };
}
