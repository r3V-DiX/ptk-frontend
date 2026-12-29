// Path: src/components/scans/mini-tracker/agent-run-helpers.ts
// Pure logic for showing AI Pentest assessments in the mini tracker: the run adapter, visibility,
// the stale cap and de-duplication. No React, no path aliases (tests import this file directly).
import type { AgentRun } from '../../../features/ai-pentest/types';
import { AI_PENTEST_HREF, runHref } from '../../../features/ai-pentest/utils/run-navigation';
import { getScanRunProgress } from '../../../features/ai-pentest/utils/run-progress-store';
import { runProgressPercent } from '../../../features/ai-pentest/utils/run-progress';
import { getRunStatus, type RunTone } from '../../../features/ai-pentest/utils/run-status';
import { parseApiTime } from '../../../features/ai-pentest/utils/time';
import { cleanHost, compareByCreatedDesc, formatDuration, type MiniTrackerAgentRun } from './tracker-helpers';

/** The backend reaper marks a run stale after this long, so a longer-running item is a stuck one. */
export const AGENT_RUN_STALE_MS = 40 * 60_000;
/** How long a finished assessment stays listed so its completion state can show. */
export const AGENT_RUN_RETAIN_MS = 30_000;
export const AGENT_POLL_ACTIVE_MS = 5_000;
export const AGENT_POLL_IDLE_MS = 30_000;

export type AgentRunSource = Pick<
  AgentRun,
  'id' | 'status' | 'current_phase' | 'progress_percent' | 'application_domain' | 'started_at' | 'completed_at' | 'error_message'
>;

type AgentState = MiniTrackerAgentRun['state'];

const STATE_OF_TONE: Readonly<Record<RunTone, AgentState>> = {
  running: 'running',
  queued: 'running',
  waiting: 'running',
  done: 'done',
  failed: 'failed',
  cancel: 'cancelled',
};

const AGENT_STATES: ReadonlySet<string> = new Set<AgentState>(['running', 'done', 'failed', 'cancelled']);

function elapsedSince(startedAt: string | null | undefined, endMs: number): string {
  const start = parseApiTime(startedAt);
  return start === null ? '00:00' : formatDuration(Math.max(0, Math.floor((endMs - start) / 1000)));
}

function describe(state: AgentState, run: AgentRunSource, elapsed: string): string {
  if (state === 'running') return run.current_phase || getRunStatus(run.status).label;
  if (state === 'done') return `Assessment complete in ${elapsed}`;
  if (state === 'failed') return run.error_message || 'Assessment failed';
  return 'Cancelled by user';
}

export function transformAgentRun(run: AgentRunSource, now: number = Date.now()): MiniTrackerAgentRun {
  const state = STATE_OF_TONE[getRunStatus(run.status).tone];
  const startedMs = parseApiTime(run.started_at);
  const elapsed = elapsedSince(run.started_at, state === 'running' ? now : (parseApiTime(run.completed_at) ?? now));
  return {
    kind: 'agent-run',
    id: run.id,
    host: cleanHost(run.application_domain ?? ''),
    state,
    rawStatus: run.status,
    pct: runProgressPercent(run),
    activity: describe(state, run, elapsed),
    elapsed,
    startedAt: run.started_at,
    completedAt: run.completed_at,
    createdAt: startedMs === null ? null : new Date(startedMs).toISOString(),
  };
}

/** A running item with its elapsed time recomputed from the UTC start time. */
export function withElapsed(item: MiniTrackerAgentRun, now: number): MiniTrackerAgentRun {
  return item.state === 'running' ? { ...item, elapsed: elapsedSince(item.startedAt, now) } : item;
}

export function isAgentRunStale(startedAt: string | null | undefined, now: number): boolean {
  const start = parseApiTime(startedAt);
  return start !== null && now - start > AGENT_RUN_STALE_MS;
}

/** The hub and the launch wizard own their data, and a run's own page already shows it. */
export function isHiddenOnPath(runId: string, pathname: string | null): boolean {
  if (!pathname) return false;
  const path = pathname.replace(/\/+$/, '');
  if (path === AI_PENTEST_HREF || path === `${AI_PENTEST_HREF}/new`) return true;
  const own = runHref(runId);
  return path === own || path.startsWith(`${own}/`);
}

/**
 * The tracked items after a poll: every active, non-stale run, plus finished runs that were tracked before
 * and finished within the retention window. Runs are de-duplicated by id, newest first.
 */
export function selectTrackedRuns(runs: readonly AgentRunSource[], previous: readonly MiniTrackerAgentRun[], now: number): MiniTrackerAgentRun[] {
  const known = new Set(previous.map((p) => p.id));
  const seen = new Set<string>();
  const tracked: MiniTrackerAgentRun[] = [];
  for (const run of runs) {
    if (seen.has(run.id)) continue;
    seen.add(run.id);
    const item = transformAgentRun(run, now);
    const keep =
      item.state === 'running'
        ? !isAgentRunStale(run.started_at, now)
        : known.has(run.id) && now - (parseApiTime(run.completed_at) ?? now) < AGENT_RUN_RETAIN_MS;
    if (keep) tracked.push(item);
  }
  return tracked.sort(compareByCreatedDesc);
}

/** A just-launched run joins the list at once; anything that is not active yet is left to the next poll. */
export function addLaunchedRun(previous: readonly MiniTrackerAgentRun[], run: AgentRunSource, now: number): MiniTrackerAgentRun[] {
  const item = transformAgentRun(run, now);
  if (item.state !== 'running') return [...previous];
  return [item, ...previous.filter((p) => p.id !== item.id)].sort(compareByCreatedDesc);
}

/**
 * An assessment also opens a plain scan row whose own progress the backend never updates (it stays at 0%).
 * While that scan runs it shows the assessment's canonical progress, the value the run page ring shows.
 */
export function withAssessmentProgress<T extends { id: string; state: string; pct: number }>(scan: T): T {
  const linked = scan.state === 'running' ? getScanRunProgress(scan.id) : undefined;
  return linked && linked.percent !== scan.pct ? { ...scan, pct: linked.percent } : scan;
}

export function pollIntervalMs(hasActive: boolean): number {
  return hasActive ? AGENT_POLL_ACTIVE_MS : AGENT_POLL_IDLE_MS;
}

/** Guards what comes back from sessionStorage: anything that is not a tracked assessment is dropped. */
export function isTrackedAgentRun(value: unknown): value is MiniTrackerAgentRun {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.kind === 'agent-run' &&
    typeof v.id === 'string' &&
    typeof v.host === 'string' &&
    typeof v.state === 'string' &&
    AGENT_STATES.has(v.state) &&
    typeof v.pct === 'number' &&
    typeof v.activity === 'string' &&
    typeof v.elapsed === 'string'
  );
}
