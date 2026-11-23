'use client';
// Path: src/features/scheduled-scans/hooks/use-schedule-nudge.ts
// Decides when the Add Schedule button gets its ONE-TIME highlight.
//
// Flow (each step only runs if the previous one passes, to keep API traffic minimal):
//   1. exact COMPLETED scan total for the scope (existing list APIs, limit=1 -> `total`)
//   2. no active schedule already covers the scope (existing schedules list API)
//   3. claim the one-time hint server-side (atomic, cross-device) -> animate only if we won
// The claim endpoint re-checks permission, entitlement and scope ownership on the server.

import { useCallback, useEffect, useRef, useState } from 'react';
import { ptkClient } from '@/lib/api/client';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { scheduledScansAPI, claimScheduleHint } from '../services/scheduled-scans.service';
import type { ScheduledScanV2 } from '../types';
import {
  NUDGE_ANIMATION_MS,
  NUDGE_MIN_COMPLETED_SCANS,
  hasBlockingSchedule,
  nudgeScopeKey,
  type NudgeScope,
} from '../schedule-nudge-logic';

const POLL_MS = 30_000;
const PAGE = 200;
const MAX_PAGES = 5;

// Shares one in-flight claim per scope so a double mount (StrictMode, fast remount) cannot
// consume the claim in an instance that is already gone. Cleared once settled.
const inflightClaims = new Map<string, Promise<boolean>>();

async function completedTotal(scope: NudgeScope): Promise<number> {
  try {
    const res =
      scope.kind === 'global'
        ? await ptkClient.get('/api/v2/scans', { params: { status: 'completed', limit: 1, offset: 0 } })
        : await ptkClient.get(`/api/v2/targets/${encodeURIComponent(scope.id)}/scans`, {
            params: { status: 'completed', limit: 1, offset: 0 },
          });
    const d = res.data;
    const total = d?.meta?.pagination?.total ?? d?.total;
    if (typeof total === 'number') return total;
    const list = Array.isArray(d?.data) ? d.data : (d?.items ?? []);
    return list.length;
  } catch {
    return 0;
  }
}

async function activeSchedules(scope: NudgeScope): Promise<ScheduledScanV2[]> {
  try {
    if (scope.kind === 'global') {
      const all: ScheduledScanV2[] = [];
      let page = 0;
      while (true) {
        const r = await scheduledScansAPI.list({ is_active: true, limit: PAGE, offset: page * PAGE });
        all.push(...(r?.items ?? []));
        if (!r?.has_more || !r?.items?.length) break;
        page++;
      }
      return all;
    }
    if (scope.kind === 'target') {
      // Backend resolves host-name / bulk matches (+ the parent group's, filtered out by the rules).
      const r = await scheduledScansAPI.list({ is_active: true, target_id: scope.id, limit: PAGE });
      return r?.items ?? [];
    }
    // Group: group-specific schedules AND bulk schedules, so scan the active workspace list.
    const all: ScheduledScanV2[] = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const r = await scheduledScansAPI.list({ is_active: true, limit: PAGE, offset: page * PAGE });
      all.push(...(r?.items ?? []));
      if (!r?.has_more) break;
    }
    return all;
  } catch {
    return [];
  }
}

function claim(scope: NudgeScope, key: string): Promise<boolean> {
  const existing = inflightClaims.get(key);
  if (existing) return existing;
  const p = claimScheduleHint(
    scope.kind === 'global' ? { scope: 'global' } : { scope: scope.kind, scope_id: scope.id },
  ).finally(() => inflightClaims.delete(key));
  inflightClaims.set(key, p);
  return p;
}

const STORAGE_KEY_PREFIX = 'ptk_schedule_nudge_seen:';

function isNudgeSeen(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(`${STORAGE_KEY_PREFIX}${key}`) === 'true';
  } catch {
    return false;
  }
}

function markNudgeSeen(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${key}`, 'true');
  } catch {}
}

interface Options {
  /** Set false until the scope's data (e.g. child hosts, verification) has loaded. */
  enabled?: boolean;
  /** Individual targets must be ownership-verified; unverified ones never animate. */
  requireVerified?: boolean;
  isVerified?: boolean;
  /** Known scan count from parent page to trigger immediately without extra request */
  completedCount?: number;
  /** Change this to re-check immediately (e.g. when the page already learned a scan finished). */
  refreshKey?: string | number;
  workspaceId?: string;
}

/** Returns true for the highlight period, once per user+scope, when the Add Schedule button should pulse. */
export function useScheduleNudge(scope: NudgeScope, opts: Options = {}): boolean {
  const { enabled = true, requireVerified = false, isVerified = true, completedCount, refreshKey, workspaceId } = opts;
  const { isEntitled } = useEntitlement('scheduled_scans');
  const reduceMotion = useReducedMotion();
  const [pulse, setPulse] = useState(false);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scopeRef = useRef(scope);
  useEffect(() => { scopeRef.current = scope; }); // declared before the evaluate effect, so it runs first
  const key = nudgeScopeKey(scope, workspaceId);
  const doneRef = useRef<string | null>(null); // scope key whose outcome is final for this mount
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Eligible when enabled, entitled to scheduled_scans, not reduced motion, and verified (if required)
  const eligible = enabled && isEntitled && !reduceMotion && (!requireVerified || isVerified);

  const evaluate = useCallback(async (): Promise<'wait' | 'final'> => {
    const sc = scopeRef.current;
    if (sc.kind === 'group' && sc.childHosts.length === 0) return 'final'; // nothing schedulable

    // Do not repeat if already saved in localStorage
    if (isNudgeSeen(key)) return 'final';

    try {
      let count = typeof completedCount === 'number' ? completedCount : 0;
      if (count < NUDGE_MIN_COMPLETED_SCANS) {
        const apiTotal = await completedTotal(sc);
        count = Math.max(count, apiTotal);
      }
      if (count < NUDGE_MIN_COMPLETED_SCANS) return 'wait';
      if (hasBlockingSchedule(sc, await activeSchedules(sc))) return 'final';

      // Atomically claim server-side before animating. If another session or device already won,
      // claim() resolves to false, preventing cross-device duplicate nudges.
      const won = await claim(sc, key).catch(() => false);

      // Save animation state in localStorage so it never repeats on refresh, revisit or re-render
      markNudgeSeen(key);

      if (!won || !isMountedRef.current) return 'final';

      // Blink ONCE for approximately 3–4 seconds (~3600ms), then stop completely
      setPulse(true);
      timerRef.current = setTimeout(() => {
        if (isMountedRef.current) setPulse(false);
      }, NUDGE_ANIMATION_MS);
    } catch {
      // Unauthorized / forbidden / rate-limited / offline: no animation, never surface an error.
    }
    return 'final';
  }, [key, completedCount]);

  useEffect(() => {
    if (!eligible || doneRef.current === key || isNudgeSeen(key)) return;
    let cancelled = false;
    let poll: ReturnType<typeof setTimeout> | null = null;

    const run = async () => {
      if (cancelled || doneRef.current === key || isNudgeSeen(key)) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        poll = setTimeout(run, POLL_MS);
        return;
      }
      const outcome = await evaluate();
      if (cancelled) return;
      if (outcome === 'final') doneRef.current = key;
      else poll = setTimeout(run, POLL_MS); // still < 3 completed: wait for a scan to finish
    };

    const onVisible = () => { if (document.visibilityState === 'visible' && !poll) void run(); };
    document.addEventListener('visibilitychange', onVisible);
    void run();
    return () => {
      cancelled = true;
      if (poll) clearTimeout(poll);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [eligible, key, evaluate, refreshKey]);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  // Never leave the highlight on when it stops being allowed (e.g. reduced motion toggled).
  return pulse && !reduceMotion;
}
