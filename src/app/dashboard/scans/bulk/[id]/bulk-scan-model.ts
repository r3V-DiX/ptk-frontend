// src/app/dashboard/scans/bulk/[id]/bulk-scan-model.ts
// Pure derivations for the Bulk Scan page: status mapping, counters, per-target severity and score,
// and cross-target finding consolidation. No React, no I/O.

import type { Finding } from '@/features/findings/services/findings.service';
import type { BulkScanDetail, ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { extractCVE } from '@/features/findings/services/findings.service';
import { computeScore, countBySeverity, findingSeverity, type SeverityCounts } from '@/features/scans/lib/scan-metrics';
import { SEV_ORDER, type SevKey } from '@/lib/utils/severity';
import type { ToolStatusMap } from './use-child-tool-statuses';

export interface BulkCapabilities {
    can_cancel?: boolean;
    can_delete?: boolean;
    can_export?: boolean;
}

/** The detail endpoint also returns `capabilities` and `error`, which the shared type does not declare. */
export type BulkDetail = BulkScanDetail & { capabilities?: BulkCapabilities; error?: string | null };

// ── Status mapping ────────────────────────────────────────────────────────────

export type ChildPhase = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
export type BulkView = 'queued' | 'running' | 'done' | 'partial' | 'failed' | 'cancelled';

/** Child scan statuses arrive UPPERCASE; the bulk status arrives lowercase. Always compare normalised. */
export function childPhase(status: string): ChildPhase {
    switch ((status || '').toLowerCase()) {
        case 'completed': return 'done';
        case 'failed':
        case 'timeout': return 'failed';
        case 'cancelled':
        case 'cancelling': return 'cancelled';
        case 'queued': return 'queued';
        default: return 'running';
    }
}

/** A child that can still change: queued, running, or waiting for a worker to acknowledge a cancel. */
export function isChildLive(status: string): boolean {
    const phase = childPhase(status);
    return phase === 'queued' || phase === 'running' || (status || '').toLowerCase() === 'cancelling';
}

export function isActiveBulkStatus(status: string): boolean {
    const normalised = (status || '').toLowerCase();
    return normalised === 'queued' || normalised === 'running';
}

export type ToolState = 'wait' | 'run' | 'done' | 'fail' | 'skip' | 'unknown';

export function toolState(status: string | undefined): ToolState {
    switch (status) {
        case 'done': return 'done';
        case 'running': return 'run';
        case 'failed':
        case 'timed_out': return 'fail';
        case 'skipped':
        case 'cancelled': return 'skip';
        case 'pending': return 'wait';
        default: return 'unknown';
    }
}

export function isToolFinished(state: ToolState): boolean {
    return state === 'done' || state === 'fail' || state === 'skip';
}

/** One verdict per tool across the targets whose tool statuses are loaded. */
export type ToolOutcome = 'done' | 'fail' | 'skip';

/** Failed on any target is failed; otherwise done if it finished anywhere; skipped or not yet known is grey. */
export function deriveToolOutcomes(
    children: readonly ChildScanSummary[],
    toolStatuses: ToolStatusMap,
    toolIds: readonly string[],
): Record<string, ToolOutcome> {
    const outcomes: Record<string, ToolOutcome> = {};
    for (const id of toolIds) {
        let outcome: ToolOutcome = 'skip';
        for (const child of children) {
            const state = toolState(toolStatuses[child.id]?.[id]);
            if (state === 'fail') {
                outcome = 'fail';
                break;
            }
            if (state === 'done') outcome = 'done';
        }
        outcomes[id] = outcome;
    }
    return outcomes;
}

// ── Counters ──────────────────────────────────────────────────────────────────

export interface BulkCounts {
    total: number;
    done: number;
    failed: number;
    cancelled: number;
    running: number;
    queued: number;
    /** Targets in a terminal state (done + failed + cancelled). */
    finished: number;
    /** True when every target's child scan is loaded, so counts come from the children themselves. */
    exact: boolean;
}

/**
 * `completed_targets` already includes failed, cancelled and timed-out children, and counters go stale after a
 * cancel. So with every child loaded the children are the source of truth; otherwise the counters are used.
 */
export function deriveCounts(bulk: BulkDetail, children: readonly ChildScanSummary[]): BulkCounts {
    const total = bulk.total_targets || bulk.child_scans_total || children.length;
    const phases = children.map(child => childPhase(child.status));
    const count = (phase: ChildPhase) => phases.filter(p => p === phase).length;
    const exact = total > 0 && children.length >= total;

    if (exact) {
        const done = count('done');
        const failed = count('failed');
        const cancelled = count('cancelled');
        return { total, done, failed, cancelled, running: count('running'), queued: count('queued'), finished: done + failed + cancelled, exact };
    }
    const failed = bulk.failed_targets || 0;
    const finished = Math.min(total, bulk.completed_targets || 0);
    const running = count('running');
    return {
        total,
        done: Math.max(0, finished - failed),
        failed,
        cancelled: 0,
        running,
        queued: Math.max(0, total - finished - running),
        finished,
        exact,
    };
}

export function deriveView(bulk: BulkDetail, counts: BulkCounts): BulkView {
    switch ((bulk.status || '').toLowerCase()) {
        case 'queued': return 'queued';
        case 'running': return 'running';
        case 'cancelled': return 'cancelled';
        case 'failed': return 'failed';
        default: return counts.failed > 0 ? 'partial' : 'done';
    }
}

/** Checks (target x tool) that have finished, from the per-target tool statuses that are already loaded. */
export interface ChecksProgress {
    done: number;
    total: number;
    /** Targets whose every tool has finished. */
    targetsDone: number;
    /** Finished targets per tool id. */
    perTool: Readonly<Record<string, number>>;
}

/**
 * A tool counts as finished when its reported status is done, failed, skipped, cancelled or timed out. For a target whose
 * tool statuses are not loaded, a terminal child scan means every tool finished and anything else means none did.
 */
export function deriveChecks(
    children: readonly ChildScanSummary[],
    toolStatuses: ToolStatusMap,
    toolIds: readonly string[],
    totalTargets: number,
): ChecksProgress {
    const perTool: Record<string, number> = Object.fromEntries(toolIds.map(id => [id, 0]));
    let done = 0;
    let targetsDone = 0;
    for (const child of children) {
        const terminal = !isChildLive(child.status);
        const statuses = toolStatuses[child.id];
        let finishedHere = 0;
        for (const id of toolIds) {
            if (terminal || isToolFinished(toolState(statuses?.[id]))) {
                finishedHere++;
                perTool[id]++;
            }
        }
        done += finishedHere;
        if (toolIds.length > 0 && finishedHere === toolIds.length) targetsDone++;
    }
    return { done, total: totalTargets * toolIds.length, targetsDone, perTool };
}

/**
 * One progress value for the whole page: finished checks over all checks, never below the backend's own percentage.
 * Held at 99 until the bulk reaches a terminal state, so 100 always means "finished".
 */
export function deriveProgress(bulk: BulkDetail, checks: ChecksProgress, view: BulkView): number {
    if (view === 'done' || view === 'partial' || view === 'failed') return 100;
    const fromChecks = checks.total > 0 ? Math.floor((checks.done / checks.total) * 100) : 0;
    const value = Math.max(fromChecks, Math.max(0, Math.min(100, bulk.progress_percent || 0)));
    return view === 'cancelled' ? value : Math.min(99, value);
}

export function elapsedSeconds(bulk: BulkDetail, now: number): number | null {
    if (!bulk.started_at) return null;
    const start = Date.parse(bulk.started_at);
    const end = bulk.completed_at ? Date.parse(bulk.completed_at) : now;
    if (Number.isNaN(start) || Number.isNaN(end)) return null;
    return Math.max(0, Math.round((end - start) / 1000));
}

// ── Per-target severity and score ─────────────────────────────────────────────

export interface ToolFindings {
    count: number;
    top: SevKey;
}

export interface TargetSummary {
    counts: SeverityCounts;
    /** Findings per tool, with the highest severity each tool found on this target. */
    tools: ReadonlyMap<string, ToolFindings>;
    /** Null unless the target finished successfully. */
    score: number | null;
}

export function summariseTargets(
    children: readonly ChildScanSummary[],
    findings: readonly Finding[],
): Map<string, TargetSummary> {
    const byTarget = new Map<string, Finding[]>();
    for (const finding of findings) {
        if (!finding.target) continue;
        const list = byTarget.get(finding.target);
        if (list) list.push(finding);
        else byTarget.set(finding.target, [finding]);
    }
    const summaries = new Map<string, TargetSummary>();
    for (const child of children) {
        const own = byTarget.get(child.target) ?? [];
        const counts = countBySeverity(own);
        const tools = new Map<string, ToolFindings>();
        for (const finding of own) {
            const severity = findingSeverity(finding);
            const entry = tools.get(finding.tool);
            if (!entry) tools.set(finding.tool, { count: 1, top: severity });
            else {
                entry.count++;
                if (SEV_ORDER.indexOf(severity) < SEV_ORDER.indexOf(entry.top)) entry.top = severity;
            }
        }
        summaries.set(child.id, { counts, tools, score: childPhase(child.status) === 'done' ? computeScore(counts) : null });
    }
    return summaries;
}

export interface AverageScore {
    value: number;
    /** Finished targets the average is based on. */
    basis: number;
    /** True when targets or findings are only partly loaded, so the score may be optimistic. */
    partial: boolean;
}

export function averageScore(
    summaries: ReadonlyMap<string, TargetSummary>,
    counts: BulkCounts,
    findingsComplete: boolean,
): AverageScore | null {
    const scores = [...summaries.values()].flatMap(summary => (summary.score === null ? [] : [summary.score]));
    if (scores.length === 0) return null;
    const value = Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
    return { value, basis: scores.length, partial: !findingsComplete || scores.length < counts.total - counts.failed - counts.cancelled };
}

// ── Consolidated findings ─────────────────────────────────────────────────────

export interface FindingGroup {
    key: string;
    severity: SevKey;
    tool: string;
    title: string;
    cve: string | null;
    targets: string[];
    findings: Finding[];
}

/** Severity counts over unique issues (one per consolidated group), so the strip matches the findings list. */
export function countGroups(groups: readonly FindingGroup[]): SeverityCounts {
    const counts: SeverityCounts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    for (const group of groups) counts[group.severity]++;
    return counts;
}

export function findingCve(finding: Finding): string | null {
    return finding.cve_ids?.[0] ?? extractCVE(finding.evidence);
}

/** One row per (tool, title); the same issue on several targets collapses into one row with target chips. */
export function consolidateFindings(findings: readonly Finding[]): FindingGroup[] {
    const groups = new Map<string, FindingGroup>();
    for (const finding of findings) {
        const key = `${finding.tool}\u0000${finding.title}`;
        const severity = findingSeverity(finding);
        const group = groups.get(key);
        if (!group) {
            groups.set(key, {
                key,
                severity,
                tool: finding.tool,
                title: finding.title,
                cve: findingCve(finding),
                targets: finding.target ? [finding.target] : [],
                findings: [finding],
            });
            continue;
        }
        group.findings.push(finding);
        if (SEV_ORDER.indexOf(severity) < SEV_ORDER.indexOf(group.severity)) group.severity = severity;
        group.cve = group.cve ?? findingCve(finding);
        if (finding.target && !group.targets.includes(finding.target)) group.targets.push(finding.target);
    }
    return [...groups.values()].sort(
        (a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity) || b.targets.length - a.targets.length,
    );
}

// ── Target kinds ──────────────────────────────────────────────────────────────

/** Same keys the shared `TypeBadge` and asset labels use. */
export type TargetKind = 'domain' | 'ip' | 'ipv6' | 'url';

const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const IPV6 = /^[0-9a-f:.]+$/i;

export function targetKind(value: string): TargetKind {
    const host = value.trim();
    if (host.includes('://')) return 'url';
    if (IPV4.test(host)) return 'ip';
    const bare = host.replace(/^\[|\]$/g, '').split('%')[0];
    if (bare.includes(':') && (bare.match(/:/g)?.length ?? 0) >= 2 && IPV6.test(bare)) return 'ipv6';
    return 'domain';
}
