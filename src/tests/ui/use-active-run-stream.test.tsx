// Regression: a run's polling must not stack requests, must pass an abort signal, and must cancel on unmount.
import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgentRun } from '@/features/ai-pentest/types';

const svc = vi.hoisted(() => ({ getRun: vi.fn(), getActivityLogs: vi.fn(), getFindings: vi.fn() }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: svc }));
vi.mock('@/contexts/websocket-context', () => ({ useWebSocket: () => ({ subscribe: () => () => {} }) }));

import { useActiveRunStream } from '@/features/ai-pentest/hooks/use-active-run-stream';

const run = { id: 'arun_1', status: 'ATTACK_PLANNING', findings_count: 0 } as unknown as AgentRun;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});
afterEach(() => vi.useRealTimers());

describe('useActiveRunStream polling', () => {
  it('never overlaps requests, and aborts the in-flight set on unmount', async () => {
    const release: Array<() => void> = [];
    svc.getRun.mockImplementation(() => new Promise<AgentRun>((resolve) => release.push(() => resolve(run))));
    svc.getActivityLogs.mockResolvedValue([]);
    svc.getFindings.mockResolvedValue([]);

    const { unmount } = renderHook(() => useActiveRunStream({ activeRun: run, setActiveRun: vi.fn(), setRecentRuns: vi.fn() }));
    await act(async () => { vi.advanceTimersByTime(20_000); });
    // The first request set is still pending, so the 3.5s ticks must not start new ones.
    expect(svc.getRun).toHaveBeenCalledTimes(1);

    const signal = svc.getRun.mock.calls[0][1] as AbortSignal;
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(svc.getActivityLogs.mock.calls[0][2]).toBe(signal);
    expect(svc.getFindings.mock.calls[0][1]).toBe(signal);
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });
});
