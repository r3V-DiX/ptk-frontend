// src/app/dashboard/scans/bulk/[id]/bulk-scan-progress.ts
// Dependency-free derivations for Bulk Scan progress: child/tool status mapping, AI Finding Consolidation per target,
// the checks tally and the single progress value. No React, no I/O, no app imports, so it can be unit tested directly.
//
// A "check" is one (target x tool) pair plus one AI Finding Consolidation step per target, matching Single Scan,
// where consolidation is the final step.

export type ChildPhase = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
export type BulkView = 'queued' | 'running' | 'done' | 'partial' | 'failed' | 'cancelled';
export type ToolState = 'wait' | 'run' | 'done' | 'fail' | 'skip' | 'unknown';

/** The only fields these helpers read from a child scan. */
export interface ChildLike {
    id: string;
    status: string;
    ai_consolidation?: 'pending' | 'running' | 'done' | 'skipped' | 'failed' | 'timeout' | null;
}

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

// ── AI Finding Consolidation ──────────────────────────────────────────────────

/** `unknown` is a completed scan from before the state was recorded: finished, but never claimed as a success. */
export type AiState = 'pending' | 'running' | 'done' | 'skipped' | 'failed' | 'timeout' | 'unknown';

/** Recorded state when the backend sent one, otherwise inferred only from the scan's own status. */
export function childAiState(child: ChildLike): AiState {
    if (child.ai_consolidation) return child.ai_consolidation;
    switch ((child.status || '').toLowerCase()) {
        case 'merging': return 'running';
        case 'completed': return 'unknown';
        case 'queued':
        case 'initializing':
        case 'running': return 'pending';
        default: return 'skipped'; // failed, timed out or cancelled before consolidation could run
    }
}

/** The step is over: nothing more will happen for this child. */
export function isAiFinished(state: AiState): boolean {
    return state !== 'pending' && state !== 'running';
}

export interface ConsolidationProgress {
    total: number;
    /** Targets whose consolidation is over (done, unknown, skipped, failed or timed out). */
    finished: number;
    running: number;
    pending: number;
    done: number;
    skipped: number;
    failed: number;
    timeout: number;
}

/** Per-state tally over every target; targets whose child scan is not loaded yet count as pending. */
export function deriveConsolidation(children: readonly ChildLike[], totalTargets: number): ConsolidationProgress {
    const tally = { running: 0, pending: 0, done: 0, skipped: 0, failed: 0, timeout: 0, unknown: 0 };
    for (const child of children) tally[childAiState(child)]++;
    const total = Math.max(totalTargets, children.length);
    const pending = tally.pending + Math.max(0, total - children.length);
    return {
        total,
        finished: tally.done + tally.unknown + tally.skipped + tally.failed + tally.timeout,
        running: tally.running,
        pending,
        done: tally.done + tally.unknown,
        skipped: tally.skipped,
        failed: tally.failed,
        timeout: tally.timeout,
    };
}

// ── Checks and progress ───────────────────────────────────────────────────────

export interface ChecksProgress {
    /** Finished checks: tools plus one consolidation step per target. */
    done: number;
    total: number;
    /** Targets whose every tool and consolidation step has finished. */
    targetsDone: number;
    /** Finished targets per tool id. */
    perTool: Readonly<Record<string, number>>;
    consolidation: ConsolidationProgress;
}

type ToolStatusLookup = Readonly<Record<string, Readonly<Record<string, string>> | undefined>>;

/**
 * A tool counts as finished when its reported status is done, failed, skipped, cancelled or timed out. For a target whose
 * tool statuses are not loaded, a terminal child scan means every tool finished and anything else means none did.
 * The consolidation step of a target is finished when its AI state is over, whatever the outcome.
 */
export function deriveChecks(
    children: readonly ChildLike[],
    toolStatuses: ToolStatusLookup,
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
        const aiFinished = isAiFinished(childAiState(child));
        done += finishedHere + (aiFinished ? 1 : 0);
        if (finishedHere === toolIds.length && aiFinished) targetsDone++;
    }
    return {
        done,
        total: totalTargets * (toolIds.length + 1),
        targetsDone,
        perTool,
        consolidation: deriveConsolidation(children, totalTargets),
    };
}

/**
 * One progress value for the whole page: finished checks (tools and consolidation) over all checks, never below the
 * backend's own percentage. Held at 99 until the bulk itself reaches a terminal state, so 100 only appears once every
 * tool, every consolidation step and the bulk finalization are done.
 */
export function deriveProgress(bulk: { progress_percent?: number }, checks: ChecksProgress, view: BulkView): number {
    if (view === 'done' || view === 'partial' || view === 'failed') return 100;
    const fromChecks = checks.total > 0 ? Math.floor((checks.done / checks.total) * 100) : 0;
    const value = Math.max(fromChecks, Math.max(0, Math.min(100, bulk.progress_percent || 0)));
    return view === 'cancelled' ? value : Math.min(99, value);
}

// ── Tool results ──────────────────────────────────────────────────────────────

/** Where a tool lands in the Tool results view. A reported `timed_out` is a failure. */
export type ToolGroup = 'failed' | 'running' | 'succeeded' | 'notRun';

/** Failed first: it is what the reader came for. */
export const TOOL_GROUPS: readonly ToolGroup[] = ['failed', 'running', 'succeeded', 'notRun'];

/** `pending` only means in progress while the scan is still live; on a finished scan the tool never ran. */
export function toolGroup(status: string | undefined, live: boolean): ToolGroup {
    switch (toolState(status)) {
        case 'fail': return 'failed';
        case 'run': return 'running';
        case 'done': return 'succeeded';
        case 'wait': return live ? 'running' : 'notRun';
        default: return 'notRun';
    }
}

/** One loaded target in the scope of a Tool results view. */
export interface ToolScopeTarget {
    statuses: Readonly<Record<string, string>> | undefined;
    live: boolean;
    /** Findings per tool id; null or undefined while the findings list is not complete. */
    findings?: ReadonlyMap<string, { count: number }> | null;
}

export interface ToolAggregate {
    id: string;
    group: ToolGroup;
    /** Targets counted; every figure below is out of this number. */
    targets: number;
    failed: number;
    running: number;
    passed: number;
    notRun: number;
    /** Total findings from this tool across the targets, or null when the findings are not all loaded. */
    findings: number | null;
}

/**
 * One verdict per tool across the targets: failed if it failed on any, else in progress if it is running on any,
 * else succeeded if it passed on any, else not run.
 */
export function aggregateTools(toolIds: readonly string[], targets: readonly ToolScopeTarget[]): ToolAggregate[] {
    const findingsKnown = targets.length > 0 && targets.every(target => target.findings);
    return toolIds.map(id => {
        const row: ToolAggregate = { id, group: 'notRun', targets: targets.length, failed: 0, running: 0, passed: 0, notRun: 0, findings: findingsKnown ? 0 : null };
        for (const target of targets) {
            const group = toolGroup(target.statuses?.[id], target.live);
            if (group === 'failed') row.failed++;
            else if (group === 'running') row.running++;
            else if (group === 'succeeded') row.passed++;
            else row.notRun++;
            if (row.findings !== null) row.findings += target.findings?.get(id)?.count ?? 0;
        }
        row.group = row.failed > 0 ? 'failed' : row.running > 0 ? 'running' : row.passed > 0 ? 'succeeded' : 'notRun';
        return row;
    });
}

// ── Finding ownership ─────────────────────────────────────────────────────────

/** The only fields these helpers read from a finding. */
export interface ScanTagged {
    scan_id?: string | null;
    scan_info?: { scan_id?: string | null } | null;
}

/**
 * The child scan a finding belongs to. Hostnames are not unique across child scans, so this id is the only safe key;
 * a finding that carries none belongs to no target and is never matched by name.
 */
export function findingScanId(finding: ScanTagged): string | null {
    return finding.scan_info?.scan_id || finding.scan_id || null;
}

export function groupFindingsByScan<T extends ScanTagged>(findings: readonly T[]): Map<string, T[]> {
    const byScan = new Map<string, T[]>();
    for (const finding of findings) {
        const id = findingScanId(finding);
        if (!id) continue;
        const list = byScan.get(id);
        if (list) list.push(finding);
        else byScan.set(id, [finding]);
    }
    return byScan;
}

/** One label per finding for its target: a hostname shared by several child scans gets a counter, so they stay apart. */
export function scanLabels<T extends ScanTagged & { id: string }>(
    findings: readonly T[],
    nameOf: (finding: T) => string,
): Map<string, string> {
    const scansByName = new Map<string, Set<string>>();
    for (const finding of findings) {
        const name = nameOf(finding);
        const set = scansByName.get(name) ?? new Set<string>();
        set.add(findingScanId(finding) ?? finding.id);
        scansByName.set(name, set);
    }
    const order = new Map<string, string[]>();
    const labels = new Map<string, string>();
    for (const finding of findings) {
        const name = nameOf(finding);
        const key = findingScanId(finding) ?? finding.id;
        const seen = order.get(name) ?? [];
        if (!seen.includes(key)) seen.push(key);
        order.set(name, seen);
        labels.set(finding.id, (scansByName.get(name)?.size ?? 1) > 1 ? `${name} (${seen.indexOf(key) + 1})` : name);
    }
    return labels;
}

/**
 * The scan profile id a bulk scan was launched with, or null when it was not recorded (older scans).
 * New Scan stores `options.profile`; target-group scans store `options.preset`; otherwise the children's shared preset.
 */
export function deriveProfileId(
    options: Record<string, unknown> | null | undefined,
    children: readonly { preset?: string | null }[],
): string | null {
    for (const value of [options?.profile, options?.preset]) {
        if (typeof value === 'string' && value.trim()) return value.trim();
    }
    const presets = new Set(children.map((child) => child.preset || null));
    const [only] = presets;
    return presets.size === 1 && only ? only : null;
}
