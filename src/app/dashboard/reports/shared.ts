// src/app/dashboard/reports/shared.ts
import type React from 'react';
import type { ExportFormat } from '@/features/reports/services/reports.service';

export const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
};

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
    quick:  { icon: '⚡', label: 'Quick Check',        color: 'var(--sev-info-text)'     },
    recon:  { icon: '🔍', label: 'Recon',              color: 'var(--accent-primary-text)' },
    vuln:   { icon: '⚑',  label: 'Vulnerability',      color: 'var(--sev-high-text)'     },
    deep:   { icon: '◎',  label: 'Deep Assessment',    color: 'var(--sev-medium-text)'   },
    custom: { icon: '⚙',  label: 'Custom',             color: 'var(--text-muted)'        },
};

function inferPreset(tools: string[]): string | null {
    if (!tools || tools.length === 0) return null;
    const toolSet = new Set(tools);

    const TOOL_PRESETS: Record<string, string[]> = {
        quick:  ['httpx', 'headers', 'cors', 'dmarc'],
        recon:  ['subfinder', 'dns', 'httpx', 'headers', 'takeover'],
        vuln:   ['nuclei', 'nikto', 'wpscan', 'waf'],
        deep:   ['nmap', 'nuclei', 'nikto', 'tlsinfo', 'headers', 'cors', 'waf'],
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
    key: ExportFormat;
    label: string;
    desc: string;
    color: string;
    bg: string;
    border: string;
}[] = [
    { key: 'pdf',  label: 'PDF',  desc: 'Professional branded report', color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)',    border: 'var(--sev-critical-border)' },
    { key: 'csv',  label: 'CSV',  desc: 'Excel-friendly findings',      color: 'var(--status-success)',    bg: 'var(--status-success-bg)',  border: 'rgba(34, 197, 94, 0.30)'   },
    { key: 'json', label: 'JSON', desc: 'Structured data export',       color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',      border: 'var(--sev-medium-border)'   },
];

export const HTML_CFG = {
    label: 'HTML',
    desc:  'Stored report — opens in new tab',
    color: 'var(--sev-low-text)',
    bg:    'var(--sev-low-bg)',
    border:'var(--sev-low-border)',
};

export const TYPE_BADGE: Record<ScanType, { label: string; color: string; bg: string; border: string }> = {
    single:    { label: 'SINGLE',    color: 'var(--text-secondary)', bg: 'var(--bg-elevated)',      border: 'var(--border-default)' },
    scheduled: { label: 'SCHEDULED', color: 'var(--status-info)',    bg: 'var(--status-info-bg)',   border: 'rgba(59, 130, 246, 0.30)' },
    bulk:      { label: 'BULK',      color: 'var(--accent-primary)', bg: 'var(--accent-subtle)',    border: 'var(--accent-border)' },
};

// ── Mobile detection hook ─────────────────────────────────────────────────────
import { useState, useEffect } from 'react';

export function useIsMobile(breakpoint = 768): boolean {
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
        setIsMobile(mq.matches);
        const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
        mq.addEventListener('change', handler);
        return () => mq.removeEventListener('change', handler);
    }, [breakpoint]);
    return isMobile;
}
