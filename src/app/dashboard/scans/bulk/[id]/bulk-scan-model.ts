// src/app/dashboard/scans/bulk/[id]/bulk-scan-model.ts
// Pure derivations for the Bulk Scan page: status mapping, counters, per-target severity and score,
// and cross-target finding consolidation. No React, no I/O.

import type { Finding } from '@/features/findings/services/findings.service';
import type { BulkScanDetail, ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { extractCVE } from '@/features/findings/services/findings.service';
import { computeScore, countBySeverity, findingSeverity, type SeverityCounts } from '@/features/scans/lib/scan-metrics';
import { SEV_ORDER, type SevKey } from '@/lib/utils/severity';
import type { ToolStatusMap } from './use-child-tool-statuses';
import { childPhase, findingScanId, groupFindingsByScan, toolState, type BulkView, type ChildPhase } from './bulk-scan-progress';

// Status, checks and progress derivations live in a dependency-free module so they can be unit tested.
export {
    childAiState,
    childPhase,
    deriveChecks,
    deriveConsolidation,
    deriveProgress,
    isChildLive,
    aggregateTools,
    findingScanId,
    groupFindingsByScan,
    isToolFinished,
    scanLabels,
    toolState,
    TOOL_GROUPS,
} from './bulk-scan-progress';
export type {
    AiState,
    BulkView,
    ChecksProgress,
    ChildPhase,
    ConsolidationProgress,
    ToolAggregate,
    ToolGroup,
    ToolScopeTarget,
    ToolState,
} from './bulk-scan-progress';

export interface BulkCapabilities {
    can_cancel?: boolean;
    can_delete?: boolean;
    can_export?: boolean;
}

/** The detail endpoint also returns `capabilities` and `error`, which the shared type does not declare. */
export type BulkDetail = BulkScanDetail & { capabilities?: BulkCapabilities; error?: string | null };

// ── Status mapping ────────────────────────────────────────────────────────────

export function isActiveBulkStatus(status: string): boolean {
    const normalised = (status || '').toLowerCase();
    return normalised === 'queued' || normalised === 'running';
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
    /** Highest real CVSS among this target's findings; null when none has one (never shown as 0). */
    topCvss: number | null;
    /** Distinct CVE ids across this target's findings. */
    cveCount: number;
}

export function summariseTargets(
    children: readonly ChildScanSummary[],
    findings: readonly Finding[],
): Map<string, TargetSummary> {
    // By child scan id, never by hostname: two child scans can share a host and must not share findings.
    const byScan = groupFindingsByScan(findings);
    const summaries = new Map<string, TargetSummary>();
    for (const child of children) {
        const own = byScan.get(child.id) ?? [];
        const counts = countBySeverity(own);
        const tools = new Map<string, ToolFindings>();
        const cves = new Set<string>();
        let topCvss: number | null = null;
        for (const finding of own) {
            const cvss = findingCvss(finding);
            if (cvss !== null && (topCvss === null || cvss > topCvss)) topCvss = cvss;
            const cve = findingCve(finding);
            if (cve) cves.add(cve);
            const severity = findingSeverity(finding);
            const entry = tools.get(finding.tool);
            if (!entry) tools.set(finding.tool, { count: 1, top: severity });
            else {
                entry.count++;
                if (SEV_ORDER.indexOf(severity) < SEV_ORDER.indexOf(entry.top)) entry.top = severity;
            }
        }
        summaries.set(child.id, { counts, tools, score: childPhase(child.status) === 'done' ? computeScore(counts) : null, topCvss, cveCount: cves.size });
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
    /** Highest CVSS score in the group, or null when none of its findings has one. */
    cvss: number | null;
    cwe: string | null;
    owasp: string | null;
    /** Target of each distinct child scan the issue was found in (a host shared by two scans appears twice). */
    targets: string[];
    /** Distinct child scans the issue was found in. */
    scanIds: string[];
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

/** Only a real, positive score: a missing CVSS is never shown as 0. */
export function findingCvss(finding: Finding): number | null {
    const score = finding.cvss_score;
    return typeof score === 'number' && Number.isFinite(score) && score > 0 ? score : null;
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
                cvss: findingCvss(finding),
                cwe: finding.cwe_id ?? null,
                owasp: finding.owasp_category ?? null,
                targets: finding.target ? [finding.target] : [],
                scanIds: findingScanId(finding) ? [findingScanId(finding)!] : [],
                findings: [finding],
            });
            continue;
        }
        group.findings.push(finding);
        if (SEV_ORDER.indexOf(severity) < SEV_ORDER.indexOf(group.severity)) group.severity = severity;
        group.cve = group.cve ?? findingCve(finding);
        const cvss = findingCvss(finding);
        if (cvss !== null && (group.cvss === null || cvss > group.cvss)) group.cvss = cvss;
        group.cwe = group.cwe ?? finding.cwe_id ?? null;
        group.owasp = group.owasp ?? finding.owasp_category ?? null;
        const scanId = findingScanId(finding);
        if (scanId && !group.scanIds.includes(scanId)) {
            group.scanIds.push(scanId);
            if (finding.target) group.targets.push(finding.target);
        }
    }
    return [...groups.values()].sort(
        (a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity) || b.scanIds.length - a.scanIds.length,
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
