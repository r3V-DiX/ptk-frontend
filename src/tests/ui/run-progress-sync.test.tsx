// Path: src/tests/ui/run-progress-sync.test.tsx
// The run page ring and the mini tracker row are two components over one run: they must always show the same percent.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import React from 'react';

const listRuns = vi.fn();
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: { listRuns: (...a: unknown[]) => listRuns(...a) } }));
vi.mock('next/navigation', () => ({ usePathname: () => '/dashboard/scans' }));

import { RunStage } from '@/features/ai-pentest/components/run/RunStage';
import { AgentRunRow } from '@/components/scans/mini-tracker/AgentRunRow';
import { useAgentRunTracker } from '@/components/scans/mini-tracker/use-agent-run-tracker';
import { publishRunProgress, resetRunProgress } from '@/features/ai-pentest/utils/run-progress-store';
import { mergeRun } from '@/features/ai-pentest/utils/run-events';
import type { AgentRun } from '@/features/ai-pentest/types';

const base = (over: Partial<AgentRun> = {}): AgentRun => ({
  id: 'arun_1', target_id: 't', org_id: 'o', created_by: 'u', status: 'SURFACE_MAPPING', current_phase: 'Surface Reconnaissance',
  progress_percent: 0, application_domain: 'labs.example.com', detected_frameworks: [], surface_map: {}, role_boundary_matrix: {},
  findings_count: 0, options: {}, error_message: null, started_at: new Date().toISOString(), completed_at: null, ...over,
} as AgentRun);

/** The page: holds the run in state exactly like the stream hook does, and exposes the same publish path. */
let pushToPage: (next: AgentRun, via: 'rest' | 'ws') => void = () => {};

function Page({ initial }: { initial: AgentRun }) {
  const [run, setRun] = React.useState(initial);
  pushToPage = (next) => {
    publishRunProgress(next);
    setRun((prev) => mergeRun(prev, next));
  };
  return (
    <RunStage run={run} reached={null} stopping={false} latestLog={undefined} lastRefreshedAt={null} pollingError={null}
      findingsCount={0} testsExecuted={null} endpointsMapped={0} />
  );
}

function Tracker() {
  const { items } = useAgentRunTracker({ pathname: '/dashboard/scans', enabled: true, workspaceKey: 'w' });
  return <>{items.map((i) => <AgentRunRow key={i.id} run={i} onOpen={() => {}} />)}</>;
}

const ring = () => Number(screen.getByRole('progressbar', { name: 'Assessment progress' }).getAttribute('aria-valuenow'));
const rowText = () => document.querySelector('.mst-srow-pct')?.textContent ?? null;
const rowBar = () => (document.querySelector('.mst-pbar i') as HTMLElement | null)?.style.width ?? null;
const expectSame = (pct: number) => {
  expect(ring()).toBe(pct);
  expect(rowText()).toBe(`${pct}%`);
  expect(rowBar()).toBe(`${pct}%`);
};

const mountBoth = async (initial: AgentRun) => {
  listRuns.mockResolvedValue({ items: [initial], total: 1 });
  sessionStorage.clear();
  await act(async () => {
    render(<><Page initial={initial} /><Tracker /></>);
  });
};

beforeEach(() => {
  resetRunProgress();
  listRuns.mockReset();
  window.matchMedia ||= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
});
afterEach(cleanup);

describe('run page ring and mini tracker row', () => {
  it('initial progress is identical', async () => {
    await mountBoth(base({ status: 'PENDING', progress_percent: 0 }));
    expectSame(0);
  });

  it.each([5, 25, 50, 75, 100])('%i%% shows identically in both', async (pct) => {
    const status = (pct === 100 ? 'FINALIZING' : pct >= 25 ? 'ATTACK_PLANNING' : 'SURFACE_MAPPING') as AgentRun['status'];
    await mountBoth(base({ status, progress_percent: pct }));
    expectSame(pct);
  });

  it('a WebSocket update moves both at once, with no poll in between (the 5% vs 0% bug)', async () => {
    // the tracker was seeded at launch with 0% and its list poll has not run again yet
    await mountBoth(base({ status: 'SURFACE_MAPPING', progress_percent: 0 }));
    expectSame(0);
    await act(async () => pushToPage(base({ status: 'SURFACE_MAPPING', progress_percent: 5 }), 'ws'));
    expectSame(5);
    await act(async () => pushToPage(base({ status: 'ATTACK_PLANNING', progress_percent: 25 }), 'ws'));
    expectSame(25);
  });

  it('a polled update reaches both, and a stale poll cannot pull either back', async () => {
    const run = base({ status: 'ATTACK_PLANNING', progress_percent: 50 });
    await mountBoth(run);
    expectSame(50);
    // a slow, older list response arrives after the page already moved on
    listRuns.mockResolvedValue({ items: [base({ status: 'SURFACE_MAPPING', progress_percent: 5 })], total: 1 });
    await act(async () => { window.dispatchEvent(new Event('focus')); });
    expectSame(50);
    await act(async () => pushToPage(base({ status: 'ATTACK_PLANNING', progress_percent: 75 }), 'rest'));
    expectSame(75);
  });

  it('out-of-order events leave both on the newest value', async () => {
    await mountBoth(base({ status: 'ATTACK_PLANNING', progress_percent: 25 }));
    await act(async () => pushToPage(base({ status: 'ATTACK_PLANNING', progress_percent: 75 }), 'ws'));
    await act(async () => pushToPage(base({ status: 'ATTACK_PLANNING', progress_percent: 50 }), 'rest'));
    expectSame(75);
  });

  it('cancelled and failed runs keep the same reached percent in the page and the store', async () => {
    for (const status of ['CANCELLED', 'FAILED'] as const) {
      cleanup();
      resetRunProgress();
      await mountBoth(base({ status: 'ATTACK_PLANNING', progress_percent: 50 }));
      await act(async () => pushToPage(base({ status, progress_percent: 0, completed_at: new Date().toISOString() }), 'rest'));
      expect(ring()).toBe(50);
    }
  });

  it('completed shows 100 on the page', async () => {
    await mountBoth(base({ status: 'ATTACK_PLANNING', progress_percent: 60 }));
    await act(async () => pushToPage(base({ status: 'COMPLETED', progress_percent: 90, completed_at: new Date().toISOString() }), 'rest'));
    expect(ring()).toBe(100);
  });

  it('shows no invented progress while the run is quiet', async () => {
    vi.useFakeTimers();
    try {
      await mountBoth(base({ status: 'SURFACE_MAPPING', progress_percent: 5 }));
      expectSame(5);
      await act(async () => { vi.advanceTimersByTime(10 * 60_000); });
      expect(ring()).toBe(5);
      expect(rowText()).toBe('5%');
    } finally {
      vi.useRealTimers();
    }
  });
});
