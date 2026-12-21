import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { makeRun } from './fixtures';

// A tiny in-memory stand-in for the WebSocket channel bus. The socket state is deliberately
// reported as "connected" everywhere: polling must not care.
const bus = vi.hoisted(() => {
  const handlers = new Map<string, Set<(payload: unknown) => void>>();
  return {
    handlers,
    subscribe: (channel: string, handler: (payload: unknown) => void) => {
      if (!handlers.has(channel)) handlers.set(channel, new Set());
      handlers.get(channel)?.add(handler);
      return () => handlers.get(channel)?.delete(handler);
    },
    emit: (channel: string, payload: unknown) => handlers.get(channel)?.forEach((h) => h(payload)),
  };
});
const service = vi.hoisted(() => ({
  getRun: vi.fn(),
  getActivityLogs: vi.fn(),
  getFindings: vi.fn(),
  getTestExecutions: vi.fn(),
  getCoverage: vi.fn(),
  getExplorationGraph: vi.fn(),
  getCoverageLedger: vi.fn(),
}));
vi.mock('@/contexts/websocket-context', () => ({ useWebSocket: () => ({ subscribe: bus.subscribe, isConnected: true }) }));
vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: service }));

import { useLivePoll } from '@/features/ai-pentest/hooks/use-live-poll';
import { useActiveRunStream } from '@/features/ai-pentest/hooks/use-active-run-stream';
import { useRunInsights } from '@/features/ai-pentest/hooks/use-run-insights';
import { useExplorationGraph } from '@/features/ai-pentest/hooks/use-exploration-graph';
import { useCoverageLedger } from '@/features/ai-pentest/hooks/use-coverage-ledger';

const RUN = makeRun({ id: 'arun_live' });
const CHANNEL = 'agent_run:arun_live';

let visibility: DocumentVisibilityState = 'visible';
function setVisibility(next: DocumentVisibilityState): void {
  visibility = next;
  document.dispatchEvent(new Event('visibilitychange'));
}
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });
const emit = (payload: unknown) => act(() => bus.emit(CHANNEL, payload));

beforeEach(() => {
  vi.useFakeTimers();
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  bus.handlers.clear();
  service.getRun.mockResolvedValue(RUN);
  service.getActivityLogs.mockResolvedValue([]);
  service.getFindings.mockResolvedValue([]);
  service.getTestExecutions.mockResolvedValue([]);
  service.getCoverage.mockResolvedValue({ tests_executed: 0 });
  service.getExplorationGraph.mockResolvedValue({ agent_run_id: 'arun_live', nodes: [], edges: [], metrics: {} });
  service.getCoverageLedger.mockResolvedValue({ agent_run_id: 'arun_live', completeness: {}, gaps: [], entries: [], summary_markdown: '' });
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('useLivePoll', () => {
  it('polls while live, pauses while the tab is hidden and refetches once when visible again', async () => {
    const load = vi.fn();
    renderHook(() => useLivePoll(load, 1000, true));
    await advance(3000);
    expect(load).toHaveBeenCalledTimes(3);

    setVisibility('hidden');
    await advance(10_000);
    expect(load).toHaveBeenCalledTimes(3);

    setVisibility('visible');
    expect(load).toHaveBeenCalledTimes(4);
    await advance(2000);
    expect(load).toHaveBeenCalledTimes(6);
  });

  it('fetches one last time when the run stops being live, then stops', async () => {
    const load = vi.fn();
    const { rerender } = renderHook(({ live }) => useLivePoll(load, 1000, live), { initialProps: { live: true } });
    await advance(2000);
    expect(load).toHaveBeenCalledTimes(2);
    rerender({ live: false });
    expect(load).toHaveBeenCalledTimes(3);
    await advance(10_000);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('never polls a run that is not live', async () => {
    const load = vi.fn();
    renderHook(() => useLivePoll(load, 1000, false));
    await advance(10_000);
    expect(load).not.toHaveBeenCalled();
  });
});

describe('useActiveRunStream', () => {
  // State setters are stable in the app; the same must hold here or every render would refetch.
  const setActiveRun = vi.fn();
  const setRecentRuns = vi.fn();
  const setup = (run = RUN) =>
    renderHook(({ activeRun }) => useActiveRunStream({ activeRun, setActiveRun, setRecentRuns }), { initialProps: { activeRun: run } });

  it('polls every 3.5s even though the socket reports connected and stays silent', async () => {
    setup();
    await flush();
    expect(service.getRun).toHaveBeenCalledTimes(1);
    await advance(3500);
    expect(service.getRun).toHaveBeenCalledTimes(2);
    await advance(3500);
    expect(service.getRun).toHaveBeenCalledTimes(3);
  });

  it('records when the last poll succeeded', async () => {
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    const { result } = setup();
    expect(result.current.lastRefreshedAt).toBeNull();
    await flush();
    expect(result.current.lastRefreshedAt).toBe(Date.parse('2026-01-01T10:00:00Z'));
  });

  it('drops a WebSocket log without an id and deduplicates one that the poll also returns', async () => {
    const log = { id: 'l1', agent_run_id: 'arun_live', timestamp: '2026-01-01T10:00:01Z', phase: 'p', log_type: 'thought', message: 'hello' };
    const { result } = setup();
    await flush();
    await emit({ event: 'agent_log', data: { message: 'no id', log_type: 'thought' } });
    expect(result.current.logs).toHaveLength(0);

    await emit({ event: 'agent_log', data: log });
    await emit({ event: 'agent_log', data: log });
    expect(result.current.logs).toHaveLength(1);

    service.getActivityLogs.mockResolvedValue([log]);
    await advance(3500);
    expect(result.current.logs).toHaveLength(1);
  });

  it('lets the poll win over a WebSocket finding, and ignores a repeated one', async () => {
    const event = { event: 'agent_finding', data: { id: 'f1', title: 'BOLA', severity: 'high', test_id: 'TEST-1' } };
    const { result } = setup();
    await flush();
    await emit(event);
    await emit(event);
    expect(result.current.dbFindings).toHaveLength(1);

    service.getFindings.mockResolvedValue([]);
    await advance(3500);
    expect(result.current.dbFindings).toHaveLength(0);
  });

  it('refetches once when the run turns terminal and then stops polling', async () => {
    const { rerender } = setup();
    await flush();
    rerender({ activeRun: { ...RUN, status: 'COMPLETED' } });
    await flush();
    const calls = service.getRun.mock.calls.length;
    await advance(20_000);
    expect(service.getRun).toHaveBeenCalledTimes(calls);
  });
});

describe('useRunInsights', () => {
  it('polls every 5s while live and refetches on agent_test_update', async () => {
    renderHook(() => useRunInsights('arun_live', true));
    await flush();
    expect(service.getTestExecutions).toHaveBeenCalledTimes(1);
    await advance(5000);
    expect(service.getTestExecutions).toHaveBeenCalledTimes(2);

    await emit({ event: 'agent_test_update', data: { test_id: 'TEST-1' } });
    await flush();
    expect(service.getTestExecutions).toHaveBeenCalledTimes(3);

    await emit({ event: 'agent_log', data: {} });
    await flush();
    expect(service.getTestExecutions).toHaveBeenCalledTimes(3);
  });

  it('reports tests executed from coverage, and null (never zero) when nothing loaded', async () => {
    service.getCoverage.mockResolvedValue({ tests_executed: 0 });
    const { result } = renderHook(() => useRunInsights('arun_live', false));
    expect(result.current.testsExecuted).toBeNull();
    await flush();
    expect(result.current.testsExecuted).toBe(0);
  });

  it('does not report a false zero when the request fails', async () => {
    service.getTestExecutions.mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useRunInsights('arun_live', false));
    await flush();
    expect(result.current.testsExecuted).toBeNull();
    expect(result.current.error).not.toBeNull();
  });
});

describe('useExplorationGraph', () => {
  const node = { id: 'n1', agent_run_id: 'arun_live', kind: 'goal', title: 'Goal', state: 'open', payload: {} };

  it('polls every 6s while live, independent of the socket', async () => {
    renderHook(() => useExplorationGraph({ runId: 'arun_live', isRunActive: true }));
    await flush();
    expect(service.getExplorationGraph).toHaveBeenCalledTimes(1);
    await advance(6000);
    expect(service.getExplorationGraph).toHaveBeenCalledTimes(2);
  });

  it('drops invalid payloads and applies a valid delta only once', async () => {
    const { result } = renderHook(() => useExplorationGraph({ runId: 'arun_live', isRunActive: false }));
    await flush();
    await emit({ event: 'agent_graph_update', data: { action: 'NODE_CREATED', node: { ...node, kind: 'bogus' } } });
    await emit({ event: 'agent_graph_update', data: 'garbage' });
    expect(result.current.graphData?.nodes).toHaveLength(0);

    const valid = { event: 'agent_graph_update', data: { action: 'NODE_CREATED', node } };
    await emit(valid);
    await emit(valid);
    expect(result.current.graphData?.nodes).toHaveLength(1);
  });
});

describe('useCoverageLedger', () => {
  const entry = { id: 'c1', agent_run_id: 'arun_live', surface: '/a', method: 'GET', risk_area: 'bola', outcome: 'ruled_out', evidence: '', reason: '', worker: 'w' };

  it('polls every 7s while live, independent of the socket', async () => {
    renderHook(() => useCoverageLedger({ runId: 'arun_live', isRunActive: true }));
    await flush();
    expect(service.getCoverageLedger).toHaveBeenCalledTimes(1);
    await advance(7000);
    expect(service.getCoverageLedger).toHaveBeenCalledTimes(2);
  });

  it('drops invalid payloads, and the same entry twice leaves one row', async () => {
    const { result } = renderHook(() => useCoverageLedger({ runId: 'arun_live', isRunActive: false }));
    await flush();
    const before = result.current.ledgerData;
    await emit({ event: 'agent_coverage', agent_run_id: 'arun_live', data: { completeness_pct: 'bad' } });
    await emit({ event: 'agent_coverage_entry', agent_run_id: 'arun_live', data: { ...entry, outcome: 'bogus' } });
    await emit({ event: 'agent_coverage_entry', agent_run_id: 'other_run', data: entry });
    expect(result.current.ledgerData).toBe(before);

    await emit({ event: 'agent_coverage_entry', agent_run_id: 'arun_live', data: entry });
    await emit({ event: 'agent_coverage_entry', agent_run_id: 'arun_live', data: entry });
    expect(result.current.ledgerData?.entries).toHaveLength(1);
  });
});
