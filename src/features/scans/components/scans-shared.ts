// src/features/scans/components/shared.ts
// Shared types, helpers, and config used across scans components

export const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

export const TABLE_COLS = 'minmax(180px, 1.2fr) 90px 130px 1.2fr minmax(160px, 1.3fr) 120px 44px';
export const TABLE_SELECT_COLS = '40px minmax(180px, 1.2fr) 90px 130px 1.2fr minmax(160px, 1.3fr) 120px 44px';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ScanCategory = 'single' | 'scheduled' | 'bulk';

export interface SingleScan {
    id:             string;
    target:         string;
    status:         string;
    tools:          string[];
    preset?:        string;
    findings_count: number;
    created_at:     string;
    started_at:     string | null;
    completed_at:   string | null;
    error:          string | null;
    report_path:    string | null;
    bulk_scan_id:   string | null;
    is_scheduled?:  boolean;
    task_id?:       string;
    progress?:      { percent: number; current_tool: string | null } | null;
    tool_statuses?:        Record<string, string> | null;
    ai_insights?:          unknown | null;
    findings_by_severity?: Record<string, number> | null;
    findings_preview?:     Array<{ title: string; severity: string }> | null;
}

export interface BulkScan {
    id:                string;
    status:            string;
    total_targets:     number;
    completed_targets: number;
    failed_targets:    number;
    progress_percent:  number;
    total_findings:    number;
    tools:             string[];
    preset?:           string;
    parent_target:     string | null;
    targets?:          string[];
    created_at:        string;
    started_at?:       string;
    completed_at?:     string;
    schedule_id?:      string | null;
    schedule_label?:   string | null;
    schedule_target?:  string | null;
    target_source?:    string;
}

export interface UnifiedScan {
    key:      string;
    category: ScanCategory;
    sortDate: string;
    single?:  SingleScan;
    bulk?:    BulkScan;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getScanCategory(s: SingleScan): ScanCategory {
    if (s.is_scheduled) return 'scheduled';
    if (s.task_id?.startsWith('sched_')) return 'scheduled';
    return 'single';
}

export function isActiveStatus(status: string) {
    return status === 'running' || status === 'queued' || status === 'initializing' || status === 'cancelling' || status === 'merging';
}

export { relativeTime } from '@/lib/utils/time';

export function calcDuration(started: string | null | undefined, completed: string | null | undefined): string {
    if (!started || !completed) return '—';
    const secs = Math.round((new Date(completed).getTime() - new Date(started).getTime()) / 1000);
    if (secs < 60) return `${secs}s`;
    return `${Math.floor(secs / 60)}m ${secs % 60}s`;
}

export function findingsColor(n: number): string {
    if (n === 0)  return 'var(--text-faint)';
    if (n >= 15)  return 'var(--sev-critical-text)';
    if (n >= 5)   return 'var(--sev-high-text)';
    return 'var(--sev-medium-text)';
}

// ── Preset config ─────────────────────────────────────────────────────────────

export const PRESET_CFG: Record<string, { icon: string; label: string; color: string }> = {
    quick:  { icon: '⚡', label: 'Quick',  color: 'var(--sev-info-text)'   },
    recon:  { icon: '🔍', label: 'Recon',  color: '#a78bfa'                },
    vuln:   { icon: '⚑',  label: 'Vuln',   color: 'var(--sev-high-text)'  },
    deep:   { icon: '◎',  label: 'Deep',   color: 'var(--sev-medium-text)' },
    custom: { icon: '⚙',  label: 'Custom', color: 'var(--text-muted)'     },
};

export function inferPreset(tools: string[]): string | null {
    if (!tools?.length) return null;
    const s = new Set(tools);
    const SETS: Record<string, string[]> = {
        quick: ['httpx', 'headers', 'cors', 'dmarc'],
        email: ['dmarc', 'email_headers', 'dns'],
        recon: ['subfinder', 'dns', 'httpx', 'headers', 'takeover'],
        vuln:  ['nuclei', 'nikto', 'wpscan', 'waf'],
        deep:  ['nmap', 'nuclei', 'nikto', 'tlsinfo', 'headers', 'cors', 'waf'],
    };
    let best = '', bestScore = 0;
    for (const [p, pts] of Object.entries(SETS)) {
        const score = pts.filter(t => s.has(t)).length / pts.length;
        if (score > bestScore && score >= 0.75) { bestScore = score; best = p; }
    }
    return best || null;
}

// ── Status config ─────────────────────────────────────────────────────────────

export const STATUS_CFG: Record<string, { color: string; bg: string; border: string; dot: string }> = {
    completed:   { color: 'var(--status-success)',  bg: 'var(--status-success-bg)',  border: 'var(--success-border)',  dot: 'var(--status-success)'  },
    running:     { color: 'var(--status-success)',  bg: 'var(--status-success-bg)',  border: 'var(--success-border)',  dot: 'var(--status-success)'  },
    initializing:{ color: 'var(--status-success)',  bg: 'var(--status-success-bg)',  border: 'var(--success-border)',  dot: 'var(--status-success)'  },
    merging:     { color: '#c084fc',                bg: 'rgba(147, 51, 234, 0.12)',  border: 'rgba(147, 51, 234, 0.3)',dot: '#a855f7'               },
    queued:      { color: 'var(--text-muted)',       bg: 'var(--bg-hover)',           border: 'var(--border-default)',  dot: 'var(--text-muted)'      },
    cancelling:  { color: 'var(--warn)',             bg: 'var(--warn-dim)',           border: 'var(--warn-border)',     dot: 'var(--warn)'            },
    failed:      { color: 'var(--status-error)',     bg: 'var(--status-error-bg)',    border: 'var(--danger-border)',   dot: 'var(--status-error)'    },
    cancelled:   { color: 'var(--text-muted)',       bg: 'var(--bg-hover)',           border: 'var(--border-subtle)',   dot: 'var(--text-muted)'      },
    timeout:     { color: 'var(--warn)',             bg: 'var(--warn-dim)',           border: 'var(--warn-border)',     dot: 'var(--warn)'            },
};