// src/features/scans/lib/scan-metrics.ts
// Pure scan-report maths: severity counts, security score, risk bands, priority buckets,
// "results by area" and fix-plan gain. No React, no I/O.

import type { Finding } from '@/features/findings/services/findings.service';
import { getToolDisplayName } from '@/lib/config/tools';
import { normaliseCategory } from '@/features/scans/lib/scan-findings-utils';
import { normalizeSeverity, SEV_ORDER, type SevKey } from '@/lib/utils/severity';

// ── Severity ──────────────────────────────────────────────────────────────────

export type SeverityCounts = Record<SevKey, number>;

/** Score points removed per finding of each severity. */
export const SEVERITY_WEIGHT: Record<SevKey, number> = {
    critical: 25,
    high: 10,
    medium: 4,
    low: 1,
    info: 0,
};

export const SEVERITY_COLOR: Record<SevKey, string> = {
    critical: 'var(--sev-critical)',
    high: 'var(--sev-high)',
    medium: 'var(--sev-medium)',
    low: 'var(--sev-low)',
    info: 'var(--sev-info)',
};

export function findingSeverity(finding: Finding): SevKey {
    return normalizeSeverity(finding.effective_severity || finding.severity);
}

export function countBySeverity(findings: readonly Finding[]): SeverityCounts {
    const counts: SeverityCounts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    for (const finding of findings) counts[findingSeverity(finding)]++;
    return counts;
}

/** Points each severity takes off the score. */
export function pointsLostBySeverity(counts: SeverityCounts): SeverityCounts {
    return {
        critical: counts.critical * SEVERITY_WEIGHT.critical,
        high: counts.high * SEVERITY_WEIGHT.high,
        medium: counts.medium * SEVERITY_WEIGHT.medium,
        low: counts.low * SEVERITY_WEIGHT.low,
        info: 0,
    };
}

export function computeScore(counts: SeverityCounts): number {
    const lost = SEV_ORDER.reduce((sum, key) => sum + counts[key] * SEVERITY_WEIGHT[key], 0);
    return Math.max(0, Math.min(100, 100 - lost));
}

// ── Risk bands ────────────────────────────────────────────────────────────────

export interface ScoreBand {
    label: string;
    color: string;
}

export function getScoreBand(score: number): ScoreBand {
    if (score >= 90) return { label: 'Low risk', color: 'var(--status-success)' };
    if (score >= 75) return { label: 'Needs attention', color: 'var(--sev-high)' };
    if (score >= 50) return { label: 'Moderate risk', color: 'var(--sev-medium)' };
    return { label: 'High risk', color: 'var(--sev-critical)' };
}

// ── Priority buckets ──────────────────────────────────────────────────────────

export type PriorityId = 'fix' | 'plan' | 'monitor' | 'notice';

export interface PriorityConfig {
    label: string;
    hint: string;
    /** Deadline shown on each card. */
    deadline: string;
    color: string;
}

export const PRIORITY_ORDER: readonly PriorityId[] = ['fix', 'plan', 'monitor', 'notice'];

export const PRIORITY_CONFIG: Record<PriorityId, PriorityConfig> = {
    fix: { label: 'Fix now', hint: 'Critical & high · within 7 days', deadline: 'Fix within 7 days', color: 'var(--sev-high)' },
    plan: { label: 'Plan a fix', hint: 'Medium · within 30 days', deadline: 'Fix within 30 days', color: 'var(--sev-medium)' },
    monitor: { label: 'Monitor', hint: 'Low risk · fix when convenient', deadline: 'Low risk', color: 'var(--sev-low)' },
    notice: { label: 'Notices', hint: 'For your information', deadline: 'Info only', color: 'var(--sev-info)' },
};

const PRIORITY_BY_SEVERITY: Record<SevKey, PriorityId> = {
    critical: 'fix',
    high: 'fix',
    medium: 'plan',
    low: 'monitor',
    info: 'notice',
};

export function priorityOf(severity: SevKey): PriorityId {
    return PRIORITY_BY_SEVERITY[severity];
}

export function countByPriority(findings: readonly Finding[]): Record<PriorityId, number> {
    const counts: Record<PriorityId, number> = { fix: 0, plan: 0, monitor: 0, notice: 0 };
    for (const finding of findings) counts[priorityOf(findingSeverity(finding))]++;
    return counts;
}

// ── Hero summary ──────────────────────────────────────────────────────────────

export type HeadlineKind = 'urgent' | 'plan' | 'monitor' | 'clear';

export interface Remediation {
    kind: HeadlineKind;
    /** Findings in the most urgent non-empty bucket. */
    count: number;
    /** Priority applied by the "See what to fix" action. */
    priority: PriorityId | null;
    /** Points recovered by fixing that bucket. */
    gain: number;
}

export function summariseRemediation(counts: SeverityCounts): Remediation {
    const lost = pointsLostBySeverity(counts);
    const urgent = counts.critical + counts.high;
    if (urgent > 0) return { kind: 'urgent', count: urgent, priority: 'fix', gain: lost.critical + lost.high };
    if (counts.medium > 0) return { kind: 'plan', count: counts.medium, priority: 'plan', gain: lost.medium };
    if (counts.low > 0) return { kind: 'monitor', count: counts.low, priority: 'monitor', gain: lost.low };
    return { kind: 'clear', count: 0, priority: null, gain: 0 };
}

// ── Fix plan ──────────────────────────────────────────────────────────────────

/** Open findings that carry score weight can be added to the plan. */
export function isPlannable(finding: Finding): boolean {
    return (finding.status || 'open') === 'open' && SEVERITY_WEIGHT[findingSeverity(finding)] > 0;
}

export function findingGain(finding: Finding): number {
    return SEVERITY_WEIGHT[findingSeverity(finding)];
}

// ── Results by area ───────────────────────────────────────────────────────────

/** Category shown on cards and in "Results by area". */
export function findingArea(finding: Finding): string {
    return normaliseCategory(finding.owasp_category) ?? getToolDisplayName(finding.tool);
}

export interface AreaSummary {
    name: string;
    count: number;
    worst: SevKey;
}

export function summariseAreas(findings: readonly Finding[], limit = 5): AreaSummary[] {
    const areas = new Map<string, AreaSummary>();
    for (const finding of findings) {
        const name = findingArea(finding);
        const severity = findingSeverity(finding);
        const area = areas.get(name) ?? { name, count: 0, worst: 'info' as SevKey };
        area.count++;
        if (SEV_ORDER.indexOf(severity) < SEV_ORDER.indexOf(area.worst)) area.worst = severity;
        areas.set(name, area);
    }
    return [...areas.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

// ── Scan facts ────────────────────────────────────────────────────────────────

const FINISHED_TOOL_STATES = new Set(['completed', 'finished', 'done']);

export function countFinishedChecks(
    toolStatuses: Record<string, string> | null | undefined,
    total: number,
    isCompleted: boolean,
): number {
    if (!toolStatuses) return isCompleted ? total : 0;
    return Object.values(toolStatuses).filter(status => FINISHED_TOOL_STATES.has(status)).length;
}

export function formatScanDuration(seconds: number | null | undefined): string | null {
    if (seconds == null || seconds <= 0) return null;
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.round(seconds % 60);
    if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
}

/** Running clock: m:ss, or h:mm:ss from one hour. */
export function formatClock(totalSeconds: number): string {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = String(seconds % 60).padStart(2, '0');
    return hours > 0 ? `${hours}:${String(mins).padStart(2, '0')}:${secs}` : `${mins}:${secs}`;
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
    return `${count} ${count === 1 ? singular : plural}`;
}
