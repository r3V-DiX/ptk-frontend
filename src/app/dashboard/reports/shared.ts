// src/app/dashboard/reports/shared.ts
import type React from 'react';
import type { ReportFormat } from '@/features/reports/services/reports.service';

export const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
};

export const REPORT_TABLE_GRID = 'minmax(160px, 220px) 76px 120px 95px 1fr 76px';

export interface Scan {
    id?: string;
    scan_id?: string;
    target: string;
    status: string;
    tools?: string[];
    tools_used?: string[];
    preset?: string;
    findings_count?: number;
    started_at?: string;
    completed_at?: string;
    created_at?: string;
    has_report?: boolean;
    is_scheduled?: boolean;
    findings_by_severity?: Record<string, number> | null;
    task_id?: string;
    schedule_id?: string;
    bulk_scan_id?: string;
}

export interface BulkScan {
    id: string;
    status: string;
    total_targets: number;
    completed_targets: number;
    total_findings?: number;
    tools?: string[];
    preset?: string;
    parent_target?: string;
    created_at?: string;
    started_at?: string;
    completed_at?: string;
}

export type ScanType = 'single' | 'scheduled' | 'bulk';

export const getScanId = (scan: Scan) => scan.scan_id ?? scan.id ?? '';

export function isScanScheduled(scan: Scan): boolean {
    if (scan.is_scheduled === true) return true;
    if (scan.schedule_id) return true;
    if (scan.task_id && scan.task_id.startsWith('sched_')) return true;
    return false;
}

export function findingsColor(count: number): string {
    if (count === 0)  return 'var(--text-faint)';
    if (count >= 15)  return 'var(--sev-critical-text)';
    if (count >= 5)   return 'var(--sev-high-text)';
    return 'var(--sev-medium-text)';
}

// ── Preset icon + label lookup ────────────────────────────────────────────────

const PRESET_MAP: Record<string, { icon: string; label: string; color: string }> = {
    quick:     { icon: '⚡', label: 'Quick Check',             color: 'var(--sev-info-text)'     },
    email:     { icon: '✉',  label: 'Email Security',          color: 'var(--status-success)'    },
    recon:     { icon: '🔍', label: 'Reconnaissance',          color: 'var(--accent-primary-text)' },
    network:   { icon: '⌖',  label: 'Network & Port Recon',    color: 'var(--status-info)'       },
    vuln:      { icon: '⚑',  label: 'Vulnerability Scan',      color: 'var(--sev-high-text)'     },
    injection: { icon: '💉', label: 'Web Injection Suite',     color: 'var(--accent-primary)'    },
    deep:      { icon: '◎',  label: 'Deep Assessment',         color: 'var(--sev-medium-text)'   },
    container: { icon: '◫',  label: 'Container Scan',          color: 'var(--sev-info-text)'     },
    custom:    { icon: '⚙',  label: 'Custom',                  color: 'var(--text-muted)'        },
};

function inferPreset(tools: string[]): string | null {
    if (!tools || tools.length === 0) return null;
    const toolSet = new Set(tools);

    const TOOL_PRESETS: Record<string, string[]> = {
        quick:     ['httpx', 'headers', 'cors', 'dmarc'],
        email:     ['dmarc', 'email_headers', 'dns'],
        recon:     ['subfinder', 'dns', 'httpx', 'headers', 'takeover'],
        network:   ['nmap', 'tlsinfo'],
        vuln:      ['nuclei', 'nikto', 'wpscan', 'waf'],
        injection: ['arjun', 'sqlmap', 'dalfox', 'commix', 'cors'],
        deep:      ['nmap', 'nuclei', 'nikto', 'tlsinfo', 'headers', 'cors', 'waf'],
        container: ['trivy'],
    };

    let bestMatch = '';
    let bestScore = 0;

    for (const [preset, presetTools] of Object.entries(TOOL_PRESETS)) {
        const intersection = presetTools.filter(t => toolSet.has(t)).length;
        const score = intersection / presetTools.length;
        if (score > bestScore && score >= 0.75) {
            bestScore = score;
            bestMatch = preset;
        }
    }

    return bestMatch || null;
}

export function getPresetInfo(preset: string | undefined, tools: string[] = []): {
    icon: string;
    label: string;
    color: string;
} {
    const key = preset ?? inferPreset(tools) ?? 'custom';
    return PRESET_MAP[key] ?? PRESET_MAP.custom;
}

// ── Export format configs ─────────────────────────────────────────────────────

export const FORMAT_CFG: {
    key: ReportFormat;
    label: string;
    desc: string;
    color: string;
    bg: string;
    border: string;
}[] = [
    { key: 'html', label: 'HTML', desc: 'Interactive web security report', color: '#6366F1', bg: 'rgba(99,102,241,0.07)',  border: 'rgba(99,102,241,0.18)' },
    { key: 'pdf',  label: 'PDF',  desc: 'Professional executive & technical PDF', color: '#B45309', bg: 'rgba(180,83,9,0.06)',    border: 'rgba(180,83,9,0.16)' },
    { key: 'docx', label: 'DOCX', desc: 'Editable Microsoft Word report',   color: '#2563EB', bg: 'rgba(37,99,235,0.06)',   border: 'rgba(37,99,235,0.16)' },
    { key: 'csv',  label: 'CSV',  desc: 'Excel-friendly findings spreadsheet', color: '#047857', bg: 'rgba(4,120,87,0.06)',    border: 'rgba(4,120,87,0.16)' },
    { key: 'json', label: 'JSON', desc: 'Canonical structured findings payload', color: '#8B5CF6', bg: 'rgba(139,92,246,0.06)', border: 'rgba(139,92,246,0.16)' },
];

export const HTML_CFG = FORMAT_CFG[0];

export function getAssessmentTitle(preset?: string, tools: string[] = [], isBulk?: boolean): string {
    if (isBulk) return 'Bulk Perimeter Security Assessment';
    const p = (preset ?? inferPreset(tools) ?? '').toLowerCase();
    if (p === 'quick') return 'Quick Perimeter Assessment';
    if (p === 'recon') return 'Attack Surface Reconnaissance';
    if (p === 'vuln') return 'Web Application Vulnerability Assessment';
    if (p === 'deep') return 'Full-Scope Technical Security Audit';
    
    const toolSet = new Set(tools.map(t => t.toLowerCase()));
    if (toolSet.has('nuclei') || toolSet.has('nikto') || toolSet.has('wpscan')) {
        return 'Web Application Security Assessment';
    }
    if (toolSet.has('nmap') || toolSet.has('tlsinfo')) {
        return 'Network & Infrastructure Audit';
    }
    if (toolSet.has('headers') || toolSet.has('cors') || toolSet.has('dmarc') || toolSet.has('email_headers')) {
        return 'HTTP Configuration & Posture Audit';
    }
    if (toolSet.has('subfinder') || toolSet.has('dns') || toolSet.has('httpx')) {
        return 'Asset Discovery & Surface Mapping';
    }
    return 'Security Assessment & Audit';
}

export function formatReportDate(iso?: string | null): { dateStr: string; fullStr: string } {
    if (!iso) return { dateStr: '—', fullStr: '—' };
    const d = new Date(iso);
    const dateStr = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
    const timeStr = d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
    return {
        dateStr: `${dateStr} · ${timeStr}`,
        fullStr: `${dateStr} at ${timeStr}`,
    };
}

export const TYPE_BADGE: Record<ScanType, { label: string; color: string; bg: string; border: string }> = {
    single:    { label: 'Single Scan', color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' },
    scheduled: { label: 'Scheduled',   color: 'var(--accent-primary)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
    bulk:      { label: 'Bulk Scan',   color: 'var(--accent-primary)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
};

// ── Mobile detection hook ─────────────────────────────────────────────────────
import { useState, useEffect } from 'react';

export function useIsMobile(breakpoint = 768): boolean {
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
        const matches = mq.matches;
        queueMicrotask(() => setIsMobile(matches));
        const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
        mq.addEventListener('change', handler);
        return () => mq.removeEventListener('change', handler);
    }, [breakpoint]);
    return isMobile;
}
