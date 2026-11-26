// src/app/dashboard/targets/shared.ts
import type React from 'react';
import { gradeFor, type Grade } from '@/lib/utils/score-grade';

export const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
export const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
};

// ── Raw scan shape from /api/v2/scans ────────────────────────────────────────
export interface RawScan {
    id?: string;
    scan_id?: string;
    target: string;
    status: string;
    tools?: string[];
    tools_used?: string[];
    findings_count?: number;
    findings_by_severity?: {
        critical?: number;
        high?: number;
        medium?: number;
        low?: number;
        info?: number;
    };
    started_at: string;
    completed_at?: string;
    is_scheduled?: boolean;
}

// ── Stats shape — widened to support both single targets and group aggregates ─
// Keep one canonical definition here so ApiTarget and ApiTargetWithHierarchy
// never conflict over the stats field.
export interface TargetStats {
    total_scans:      number;
    open_findings:    number;
    total_findings:   number;
    fixed_findings:   number;
    score:            number;
    by_severity: {
        critical: number;
        high:     number;
        medium:   number;
        low:      number;
        info:     number;
        [key: string]: number;   // allow Record<string,number> usage
    };
    open_by_severity: {
        critical: number;
        high:     number;
        medium:   number;
        low:      number;
        info:     number;
        [key: string]: number;
    };
    last_scan_status: string | null;
    // Group-only fields (undefined for real targets)
    child_count?:      number;
    children_at_risk?: {
        id:           string;
        host:         string;
        score:        number;
        open_critical: number;
        open_high:     number;
    }[];
}

// ── Real API target shape from /api/v2/targets (list). The detail page's ─────
// /api/v2/targets/{id}/summary read returns the same to_dict()+stats shape
// (see [id]/page.tsx's own TargetDetail type).
export interface ApiTarget {
    id:              string;
    user_id:         string;
    host:            string;
    name:            string | null;
    tags:            string[];
    notes:           string | null;
    is_active:       boolean;
    // Hierarchy fields — present after Session A migration
    is_group:        boolean;
    parent_id:       string | null;
    parent?:         { id: string; host: string; name: string | null } | null;
    created_at:      string;
    updated_at:      string | null;
    last_scanned_at: string | null;
    type:            string;   // "domain" | "subdomain" | "ip" | "ipv6" | "url" | "cidr"
    stats?:          TargetStats;
    is_verified?:    boolean;
    verified_at?:    string | null;
}

// ── Aggregated target (used by table/stats — works from both API and scan data)
export interface Target {
    // Real API fields (set when target exists in DB)
    id:            string | null;
    name:          string | null;
    tags:          string[];

    // Derived display fields
    host:          string;
    riskScore:     number;   // 0–100, higher = better
    riskLabel:     'Critical' | 'High' | 'Medium' | 'Low' | 'Clean';
    riskColor:     string;
    scanCount:     number;
    lastScannedAt: string | null;
    findings: {
        critical: number;
        high:     number;
        medium:   number;
        low:      number;
        info:     number;
        total:    number;
    };
    tools:          string[];
    lastScanId:     string | null;
    lastScanStatus: string | null;

    // Source tracking
    fromApi: boolean;  // true = came from /api/v2/targets (list) or /api/v2/targets/{id}/summary (detail)
}

// ── Risk calculation ─────────────────────────────────────────────────────────
const WEIGHTS = { critical: 18, high: 8, medium: 3, low: 1, info: 0.2 };

export function calcRiskScore(findings: Target['findings']): number {
    const penalty =
        findings.critical * WEIGHTS.critical +
        findings.high     * WEIGHTS.high     +
        findings.medium   * WEIGHTS.medium   +
        findings.low      * WEIGHTS.low      +
        findings.info     * WEIGHTS.info;
    return Math.max(0, Math.round(100 - penalty));
}

export function riskMeta(score: number): { label: Target['riskLabel']; color: string } {
    if (score <= 20) return { label: 'Critical', color: 'var(--sev-critical-text)' };
    if (score <= 45) return { label: 'High',     color: 'var(--sev-high-text)'     };
    if (score <= 65) return { label: 'Medium',   color: 'var(--sev-medium-text)'   };
    if (score <= 85) return { label: 'Low',      color: 'var(--sev-low-text)'      };
    return              { label: 'Clean',     color: 'var(--accent-primary)'    };
}

// ── Convert real API target → Target display shape ───────────────────────────
export function apiTargetToTarget(t: ApiTarget, scans: RawScan[]): Target {
    const stats = t.stats;

    // Find scan history for this host to get tools + lastScanId
    const hostScans = scans
        .filter(s => s.target.toLowerCase().trim() === t.host.toLowerCase().trim() && s.status === 'completed')
        .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());

    const allTools = new Set<string>();
    hostScans.forEach(s => (s.tools ?? s.tools_used ?? []).forEach(tool => allTools.add(tool)));

    const lastScan   = hostScans[0];
    const lastScanId = lastScan?.scan_id ?? lastScan?.id ?? null;

    const findings = {
        critical: stats?.by_severity?.critical ?? 0,
        high:     stats?.by_severity?.high     ?? 0,
        medium:   stats?.by_severity?.medium   ?? 0,
        low:      stats?.by_severity?.low      ?? 0,
        info:     stats?.by_severity?.info     ?? 0,
        total:    stats?.total_findings        ?? 0,
    };

    const score = stats?.score ?? calcRiskScore(findings);
    const { label, color } = riskMeta(score);

    return {
        id:             t.id,
        name:           t.name,
        tags:           t.tags ?? [],
        host:           t.host,
        riskScore:      score,
        riskLabel:      label,
        riskColor:      color,
        scanCount:      stats?.total_scans ?? hostScans.length,
        lastScannedAt:  t.last_scanned_at ?? lastScan?.started_at ?? null,
        findings,
        tools:          Array.from(allTools).sort(),
        lastScanId,
        lastScanStatus: stats?.last_scan_status ?? null,
        fromApi:        true,
    };
}

// ── Aggregate raw scans → targets (fallback when no API targets exist) ────────
export function aggregateTargets(scans: RawScan[], existingHosts: Set<string> = new Set()): Target[] {
    const map = new Map<string, {
        scans: RawScan[];
        findings: Target['findings'];
        tools: Set<string>;
    }>();

    for (const scan of scans) {
        if (scan.status !== 'completed') continue;
        const host = scan.target.toLowerCase().trim();
        if (existingHosts.has(host)) continue;

        if (!map.has(host)) {
            map.set(host, {
                scans: [],
                findings: { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 },
                tools: new Set(),
            });
        }
        const entry = map.get(host)!;
        entry.scans.push(scan);

        const sev = scan.findings_by_severity ?? {};
        const c   = sev.critical ?? 0;
        const h   = sev.high     ?? 0;
        const m   = sev.medium   ?? 0;
        const l   = sev.low      ?? 0;
        const i   = sev.info     ?? 0;
        const knownTotal = c + h + m + l + i;
        const total = scan.findings_count ?? knownTotal;
        const infoExtra = knownTotal === 0 && total > 0 ? total : i;

        entry.findings.critical += c;
        entry.findings.high     += h;
        entry.findings.medium   += m;
        entry.findings.low      += l;
        entry.findings.info     += infoExtra;
        entry.findings.total    += total;

        (scan.tools ?? scan.tools_used ?? []).forEach(t => entry.tools.add(t));
    }

    return Array.from(map.entries()).map(([host, entry]) => {
        const sorted = [...entry.scans].sort(
            (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
        );
        const lastScan   = sorted[0];
        const lastScanId = lastScan?.scan_id ?? lastScan?.id ?? null;
        const score      = calcRiskScore(entry.findings);
        const { label, color } = riskMeta(score);

        return {
            id:             null,
            name:           null,
            tags:           [],
            host,
            riskScore:      score,
            riskLabel:      label,
            riskColor:      color,
            scanCount:      entry.scans.length,
            lastScannedAt:  lastScan?.started_at ?? null,
            findings:       entry.findings,
            tools:          Array.from(entry.tools).sort(),
            lastScanId,
            lastScanStatus: lastScan?.status ?? null,
            fromApi:        false,
        };
    });
}

// ── Time helpers ─────────────────────────────────────────────────────────────
export { timeAgo } from '@/lib/utils/time';

export type SortKey    = 'host' | 'risk' | 'findings' | 'lastScanned' | 'scans';
export type SortDir    = 'asc' | 'desc';
export type RiskFilter = 'all' | 'critical' | 'high' | 'medium' | 'low' | 'clean';
export type TabKey     = 'all' | 'groups';
export type ViewMode   = 'table' | 'grid';

const GRADE_STYLE: Record<Grade, { color: string; bg: string; glow: string }> = {
    A: { color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)', glow: 'rgba(16, 185, 129, 0.3)' },
    B: { color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)', glow: 'rgba(59, 130, 246, 0.3)' },
    C: { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)', glow: 'rgba(245, 158, 11, 0.3)' },
    D: { color: '#EA580C', bg: 'rgba(234, 88, 12, 0.12)', glow: 'rgba(234, 88, 12, 0.3)' },
    F: { color: '#DC2626', bg: 'rgba(220, 38, 38, 0.12)', glow: 'rgba(220, 38, 38, 0.3)' },
};

export function scoreToGrade(score: number): { grade: Grade; color: string; bg: string; glow: string } {
    const grade = gradeFor(score);
    return { grade, ...GRADE_STYLE[grade] };
}
