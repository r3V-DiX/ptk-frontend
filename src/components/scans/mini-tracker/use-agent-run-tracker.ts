'use client';
// Path: src/components/scans/mini-tracker/use-agent-run-tracker.ts
// Running AI Pentest assessments for the global tracker. Polls the existing runs list (5s while one is active,
// 30s otherwise, paused while the tab is hidden), refreshes on focus and on the launch event, and keeps a
// sessionStorage copy so the tracker is right on the first frame after a reload.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLivePoll } from '@/features/ai-pentest/hooks/use-live-poll';
import { useRunProgressVersion } from '@/features/ai-pentest/hooks/use-run-progress';
import { getRunProgress, publishRunProgress } from '@/features/ai-pentest/utils/run-progress-store';
import { aiPentestService } from '@/features/ai-pentest/services/ai-pentest.service';
import { AGENT_RUN_STARTED_EVENT, runFromStartedEvent } from '@/features/ai-pentest/utils/run-started-event';
import { logger } from '@/lib/utils/logger';
import {
  addLaunchedRun,
  isHiddenOnPath,
  isTrackedAgentRun,
  pollIntervalMs,
  selectTrackedRuns,
  withElapsed,
} from './agent-run-helpers';
import type { MiniTrackerAgentRun } from './tracker-helpers';

const STORAGE_KEY_AGENT_RUNS = 'ptk-active-agent-runs-cache';

function readCachedRuns(): MiniTrackerAgentRun[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY_AGENT_RUNS) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isTrackedAgentRun) : [];
  } catch {
    return [];
  }
}

function writeCachedRuns(items: readonly MiniTrackerAgentRun[]): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(STORAGE_KEY_AGENT_RUNS, JSON.stringify(items));
  } catch {
    // storage unavailable or full: the tracker still works from live data
  }
}

interface Options {
  pathname: string | null;
  /** Signed in and not on a page where the tracker is hidden. */
  enabled: boolean;
  /** Changes when the workspace changes, so the list is reloaded for the new one. */
  workspaceKey: string | null | undefined;
}

export function useAgentRunTracker({ pathname, enabled, workspaceKey }: Options) {
  const [tracked, setTracked] = useState<MiniTrackerAgentRun[]>(readCachedRuns);
  const trackedRef = useRef(tracked);
  const requestRef = useRef<AbortController | null>(null);

  const commit = useCallback((next: MiniTrackerAgentRun[], persist = true) => {
    if (next.length === 0 && trackedRef.current.length === 0) return;
    trackedRef.current = next;
    setTracked(next);
    if (persist) writeCachedRuns(next);
  }, []);

  const refresh = useCallback(async () => {
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    try {
      const { items } = await aiPentestService.listRuns(undefined, undefined, request.signal);
      if (request.signal.aborted) return;
      items.forEach(publishRunProgress);
      commit(selectTrackedRuns(items, trackedRef.current, Date.now()));
    } catch (err) {
      if (!request.signal.aborted) logger.warn('[MiniScanTracker] Failed to refresh AI Pentest runs', { err });
    }
  }, [commit]);

  // First load, workspace switch, and returning to a page where the tracker shows. Unmount aborts the request.
  useEffect(() => {
    if (!enabled) return;
    void refresh();
    return () => requestRef.current?.abort();
  }, [enabled, workspaceKey, refresh]);

  const hasActive = tracked.some((item) => item.state === 'running');
  useLivePoll(refresh, pollIntervalMs(hasActive), enabled);

  useEffect(() => {
    if (!enabled) return;
    const onFocus = () => void refresh();
    const onStarted = (event: Event) => {
      const run = runFromStartedEvent(event);
      if (!run) return;
      publishRunProgress(run);
      commit(addLaunchedRun(trackedRef.current, run, Date.now()));
      void refresh();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener(AGENT_RUN_STARTED_EVENT, onStarted);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(AGENT_RUN_STARTED_EVENT, onStarted);
    };
  }, [enabled, refresh, commit]);

  // The percent shown is the canonical one the run page also shows (run-progress-store), so a socket update reaches
  // this list at once instead of at the next poll, and an older poll result can never lower it.
  const progressVersion = useRunProgressVersion();
  const items = useMemo(
    () =>
      tracked
        .filter((item) => !isHiddenOnPath(item.id, pathname))
        .map((item) => {
          const pct = getRunProgress(item.id)?.percent;
          return pct === undefined || pct === item.pct ? item : { ...item, pct };
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- progressVersion is the store's change signal
    [tracked, pathname, progressVersion],
  );
  const runningCount = useMemo(() => items.filter((item) => item.state === 'running').length, [items]);

  // Elapsed time ticks once a second, only while an assessment is on screen.
  useEffect(() => {
    if (runningCount === 0) return;
    const timer = setInterval(() => commit(trackedRef.current.map((item) => withElapsed(item, Date.now())), false), 1000);
    return () => clearInterval(timer);
  }, [runningCount, commit]);

  return { items, runningCount };
}
