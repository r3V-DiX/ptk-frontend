// src/features/scans/lib/scan-live.ts
// Pure logic for the "scan in progress" view: per-check state, headline and activity text.
// Everything is derived from the real status payload; nothing here invents progress.

import { isLiveScanStatus, type ToolStatus } from '@/features/scans/hooks/use-scan-polling';
import { getToolDisplayName } from '@/lib/config/tools';
import { pluralise } from '@/features/scans/lib/scan-metrics';

export type CheckState = 'queued' | 'running' | 'done' | 'failed' | 'timed_out' | 'skipped';

export interface LiveCheck {
    id: string;
    name: string;
    state: CheckState;
    findings: number;
    /** Pipeline stage that is not a scanner (the AI consolidation). Excluded from check counts. */
    internal?: boolean;
}

interface DeriveInput {
    tools: readonly string[];
    toolStatuses?: Record<string, ToolStatus> | null;
    currentTool: string | null;
    scanStatus: string;
    findingsByTool: Record<string, number>;
}

/** Internal pseudo-steps (e.g. the AI merge) are reported as `current_tool` but are not checks. */
const isInternalStep = (id: string) => id.startsWith('__');

function resolveState(raw: ToolStatus | undefined, isCurrent: boolean, scanStatus: string): CheckState {
    if (raw === 'done') return 'done';
    if (raw === 'failed') return 'failed';
    if (raw === 'timed_out') return 'timed_out';
    if (raw === 'cancelled') return 'skipped';
    const live = raw === 'running' || isCurrent;
    // A scan that stopped while this check was running or waiting settles it.
    if (scanStatus === 'failed') return live ? 'failed' : 'skipped';
    if (scanStatus === 'timeout') return live ? 'timed_out' : 'skipped';
    if (scanStatus === 'cancelled') return 'skipped';
    return live ? 'running' : 'queued';
}

/**
 * One entry per real check, in the order the backend reports them. Checks the backend
 * adds later (adaptive scans) appear as soon as they show up in `tool_statuses`.
 */
export function deriveChecks({ tools, toolStatuses, currentTool, scanStatus, findingsByTool }: DeriveInput): LiveCheck[] {
    const ids = [...new Set([...tools, ...Object.keys(toolStatuses ?? {})])].filter(id => !isInternalStep(id));
    // A completed scan with no per-check report finished every check.
    const assumeDone = scanStatus === 'completed' && !toolStatuses;
    return ids.map(id => ({
        id,
        name: getToolDisplayName(id),
        state: assumeDone ? 'done' : resolveState(toolStatuses?.[id], id === currentTool, scanStatus),
        findings: findingsByTool[id] ?? 0,
    }));
}

/**
 * The AI consolidation that runs after the last check (status `merging`). It is shown as the
 * final step but never counted as a check, so totals match the completed view.
 */
export function deriveConsolidationStep(scanStatus: string, currentTool: string | null): LiveCheck {
    const running = scanStatus === 'merging' || (currentTool !== null && isInternalStep(currentTool));
    let state: CheckState = 'queued';
    if (scanStatus === 'completed') state = 'done';
    else if (scanStatus === 'failed' || scanStatus === 'timeout' || scanStatus === 'cancelled') state = 'skipped';
    else if (running) state = 'running';
    return { id: '__ai_merging__', name: getToolDisplayName('__ai_merging__'), state, findings: 0, internal: true };
}

export const countDoneChecks = (checks: readonly LiveCheck[]): number =>
    checks.filter(check => check.state === 'done').length;

// ── Headline ──────────────────────────────────────────────────────────────────

export type LiveMode = 'idle' | 'running' | 'done' | 'failed' | 'stopped';

export interface LiveSummary {
    mode: LiveMode;
    /** Headline lead, e.g. "Scanning". */
    lead: string;
    /** Highlighted part of the headline (the current check), when there is one. */
    subject: string | null;
    activity: string;
}

interface SummaryInput {
    status: string;
    checks: readonly LiveCheck[];
    currentTool: string | null;
    findingsCount: number;
    resultsReady: boolean;
}

export function summariseLiveScan({ status, checks, currentTool, findingsCount, resultsReady }: SummaryInput): LiveSummary {
    const total = checks.length;
    const done = countDoneChecks(checks);
    const running = checks.filter(check => check.state === 'running');

    switch (status) {
        case 'queued':
            return { mode: 'idle', lead: 'Waiting to start', subject: null, activity: 'Your scan is queued and starts as soon as a worker is free.' };
        case 'initializing':
            return { mode: 'running', lead: 'Preparing your scan', subject: null, activity: total > 0 ? `Getting ${pluralise(total, 'check')} ready.` : 'Getting your checks ready.' };
        case 'merging':
            return { mode: 'running', lead: 'Consolidating findings', subject: null, activity: 'Cross-checking results and removing duplicates.' };
        case 'cancelling':
            return { mode: 'running', lead: 'Stopping the scan', subject: null, activity: 'Checks that already finished are kept.' };
        case 'completed':
            return {
                mode: 'done',
                lead: 'Scan complete',
                subject: null,
                activity: resultsReady
                    ? `${pluralise(findingsCount, 'finding')} across ${pluralise(total, 'check')}. Your score is ready.`
                    : 'Finalising your results…',
            };
        case 'cancelled':
            return { mode: 'stopped', lead: 'Scan cancelled', subject: null, activity: 'Checks that finished are kept. Start a new scan any time.' };
        case 'failed':
        case 'timeout': {
            const stopped = checks.find(check => check.state === 'failed' || check.state === 'timed_out');
            return {
                mode: 'failed',
                lead: status === 'timeout' ? 'This scan timed out' : 'This scan didn’t finish',
                subject: null,
                activity: stopped
                    ? `“${stopped.name}” couldn’t run. Results found so far are kept.`
                    : 'Results found so far are kept.',
            };
        }
        default: {
            const current = checks.find(check => check.id === currentTool) ?? running[0];
            if (!current) return { mode: 'running', lead: 'Scan running', subject: null, activity: 'Waiting for the next check to report in.' };
            return {
                mode: 'running',
                lead: 'Scanning',
                subject: current.name,
                activity: running.length > 1
                    ? `${running.length} checks are running side by side.`
                    : `Check ${Math.min(done + 1, total)} of ${total}`,
            };
        }
    }
}

/** Visual tone of the console for each mode (CSS variable). */
export const LIVE_TONE: Record<LiveMode, string> = {
    idle: 'var(--text-muted)',
    running: 'var(--accent-primary)',
    done: 'var(--status-success)',
    failed: 'var(--status-error)',
    stopped: 'var(--text-muted)',
};

/**
 * Progress shown in the ring. The backend percent when it reports one, otherwise the real share of
 * finished checks. Never 100 until the backend says completed.
 */
export function resolvePercent(status: string, progress: number | undefined, doneChecks: number, totalChecks: number): number {
    if (status === 'completed') return 100;
    const base = progress ?? (totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0);
    const clamped = Math.max(0, Math.min(100, base));
    return isLiveScanStatus(status) ? Math.min(99, clamped) : clamped;
}
