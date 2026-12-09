// The v2 node hook: the mock source feeds state, the real source polls, listens and cleans up, and v1 events are ignored.
import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgentNodeEvent } from '@/features/ai-pentest/types';

const svc = vi.hoisted(() => ({ getNodes: vi.fn() }));
const ws = vi.hoisted(() => ({ handlers: new Map<string, (p: unknown) => void>(), unsub: vi.fn() }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: svc }));
vi.mock('@/contexts/websocket-context', () => ({
  useWebSocket: () => ({
    subscribe: (channel: string, handler: (p: unknown) => void) => {
      ws.handlers.set(channel, handler);
      return () => {
        ws.handlers.delete(channel);
        ws.unsub(channel);
      };
    },
  }),
}));

import { useRunNodes } from '@/features/ai-pentest/hooks/use-run-nodes';
import { createMockNodePlayer, createPlayerSource, type MockClock } from '@/features/ai-pentest/mock/mock-node-source';

const ev = (node_id: string, state: AgentNodeEvent['state'], seq: number): AgentNodeEvent => ({ node_id, branch: null, state, sub_status: null, progress: state === 'done' ? 100 : 0, started_at: null, ended_at: null, seq });
const push = (runId: string, payload: unknown) => act(() => ws.handlers.get(`agent_run:${runId}`)?.(payload));

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  ws.handlers.clear();
});
afterEach(() => vi.useRealTimers());

const flush = async () => { await act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); }); };

describe('useRunNodes with a mock source', () => {
  it('feeds state from the player and clears it on replay', () => {
    const clock: MockClock = { now: () => Date.now(), setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as number) };
    const player = createMockNodePlayer({ clock });
    const source = createPlayerSource(player);
    const { result } = renderHook(() => useRunNodes({ runId: 'arun_1', live: true, source }));
    expect(Object.keys(result.current.nodes.nodes)).toHaveLength(0);
    act(() => { player.start(); vi.advanceTimersByTime(3_000); });
    expect(result.current.nodes.nodes.target.state).toBe('done');
    expect(result.current.nodes.nodes.pubdisc.state).toBe('running');
    act(() => { player.replay(); });
    expect(Object.keys(result.current.nodes.nodes)).toHaveLength(0);
    expect(svc.getNodes).not.toHaveBeenCalled();
    expect(ws.handlers.size).toBe(0);
  });

  it('delivers an existing snapshot on connect, so a refresh rebuilds the state', () => {
    const player = createMockNodePlayer();
    player.start();
    vi.advanceTimersByTime(8_000);
    const source = createPlayerSource(player);
    const { result } = renderHook(() => useRunNodes({ runId: 'arun_1', live: true, source }));
    expect(result.current.nodes.nodes.pubcrawl.state).toBe('done');
    player.reset();
  });
});

describe('useRunNodes with the real source', () => {
  it('fetches a snapshot, polls only while live, never overlaps, and aborts on unmount', async () => {
    const release: Array<() => void> = [];
    svc.getNodes.mockImplementation(() => new Promise((resolve) => release.push(() => resolve({ items: [ev('pubdisc', 'running', 2)] }))));
    const { result, unmount } = renderHook(() => useRunNodes({ runId: 'arun_1', live: true }));
    await act(async () => { vi.advanceTimersByTime(20_000); });
    expect(svc.getNodes).toHaveBeenCalledTimes(1);
    const signal = svc.getNodes.mock.calls[0][1] as AbortSignal;
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(svc.getNodes.mock.calls[0][0]).toBe('arun_1');
    await act(async () => { release[0](); await Promise.resolve(); });
    expect(result.current.nodes.nodes.pubdisc.state).toBe('running');
    await act(async () => { vi.advanceTimersByTime(3_500); });
    expect(svc.getNodes).toHaveBeenCalledTimes(2);
    unmount();
    expect(svc.getNodes.mock.calls[1][1].aborted).toBe(true);
    expect(ws.unsub).toHaveBeenCalledWith('agent_run:arun_1');
  });

  it('applies agent_node events from the run channel, ignores other events and malformed payloads', async () => {
    svc.getNodes.mockResolvedValue([ev('a', 'running', 1)]);
    const { result } = renderHook(() => useRunNodes({ runId: 'arun_1', live: true }));
    await flush();
    push('arun_1', { event: 'agent_node', data: ev('a', 'done', 3) });
    expect(result.current.nodes.nodes.a.state).toBe('done');
    push('arun_1', { event: 'agent_node', data: ev('a', 'running', 2) });
    expect(result.current.nodes.nodes.a.state).toBe('done');
    push('arun_1', { event: 'agent_log', data: { message: 'x' } });
    push('arun_1', { event: 'agent_node', data: { node_id: 'b', state: 'exploding', seq: 9 } });
    push('arun_1', { event: 'agent_node' });
    push('arun_1', null);
    expect(Object.keys(result.current.nodes.nodes)).toEqual(['a']);
  });

  it('does not poll when the run is not live, and fetches once more when it ends', async () => {
    svc.getNodes.mockResolvedValue([]);
    const { rerender } = renderHook(({ live }) => useRunNodes({ runId: 'arun_1', live }), { initialProps: { live: false } });
    await flush();
    expect(svc.getNodes).toHaveBeenCalledTimes(1); // the first load only; the "ended" refresh is skipped while it is in flight
    await act(async () => { vi.advanceTimersByTime(30_000); });
    expect(svc.getNodes).toHaveBeenCalledTimes(1);
    svc.getNodes.mockClear();
    const live = renderHook(({ l }) => useRunNodes({ runId: 'arun_2', live: l }), { initialProps: { l: true } });
    await flush();
    await act(async () => { vi.advanceTimersByTime(3_500); });
    const during = svc.getNodes.mock.calls.length;
    live.rerender({ l: false });
    await flush();
    expect(svc.getNodes.mock.calls.length).toBe(during + 1);
    rerender({ live: false });
  });

  it('shows a user-safe error when the snapshot fails and clears it once it recovers', async () => {
    svc.getNodes.mockRejectedValueOnce(new Error('boom: token=abc123'));
    const { result } = renderHook(() => useRunNodes({ runId: 'arun_1', live: true }));
    await flush();
    expect(result.current.error).toBe('Lost connection to the workflow. Retrying…');
    expect(String(result.current.error)).not.toContain('abc123');
    svc.getNodes.mockResolvedValue([ev('a', 'done', 1)]);
    await act(async () => { vi.advanceTimersByTime(3_500); });
    await flush();
    expect(result.current.error).toBeNull();
    expect(result.current.nodes.nodes.a.state).toBe('done');
  });

  it('keeps runs apart: switching runs shows nothing from the previous run', async () => {
    svc.getNodes.mockResolvedValueOnce([ev('a', 'done', 1)]).mockImplementation(() => new Promise(() => undefined));
    const { result, rerender } = renderHook(({ id }) => useRunNodes({ runId: id, live: true }), { initialProps: { id: 'arun_1' } });
    await flush();
    expect(result.current.nodes.nodes.a.state).toBe('done');
    rerender({ id: 'arun_2' });
    expect(Object.keys(result.current.nodes.nodes)).toHaveLength(0);
  });
});
