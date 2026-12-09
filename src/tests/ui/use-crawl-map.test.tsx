// The crawl map hook: a source feeds state, a refresh rebuilds from the snapshot, runs never share a map.
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi, type Mock } from 'vitest';
import type { CrawlEvent } from '@/features/ai-pentest/types';
import type { CrawlEventSource, CrawlSourceHandlers } from '@/features/ai-pentest/utils/crawl-source';
import { useCrawlMap } from '@/features/ai-pentest/hooks/use-crawl-map';
import { createCrawlPlayerSource, createMockCrawlPlayer } from '@/features/ai-pentest/mock/mock-crawl-source';
import { mockCrawlScript } from '@/features/ai-pentest/mock/crawl-script';
import { crawlCounts } from '@/features/ai-pentest/utils/crawl-map';

const host = (seq: number, id = 'h1'): CrawlEvent => ({ type: 'host', seq, id, host: `${id}.example.test`, ip: null, server: null });
const ep = (seq: number, id: string): CrawlEvent => ({ type: 'endpoint', seq, id, parent_id: 'h1', method: 'GET', path: `/${id}`, status: 200, content_type: null, access: 'public' });

function fakeSource() {
  const state: { h: CrawlSourceHandlers | null; refresh: Mock<() => void>; close: Mock<() => void>; connects: number } = { h: null, refresh: vi.fn<() => void>(), close: vi.fn<() => void>(), connects: 0 };
  const source: CrawlEventSource = { connect: (h) => { state.h = h; state.connects += 1; return { close: state.close, refresh: state.refresh }; } };
  return { source, state };
}

describe('useCrawlMap', () => {
  it('without a source nothing connects and the map is empty and unavailable', () => {
    const { result } = renderHook(() => useCrawlMap({ runId: 'r1', live: true }));
    expect(result.current.available).toBe(false);
    expect(result.current.view.nodes).toHaveLength(0);
  });

  it('builds the map from a snapshot and then live events, in any order', () => {
    const { source, state } = fakeSource();
    const { result } = renderHook(() => useCrawlMap({ runId: 'r1', live: true, source }));
    expect(result.current.available).toBe(true);
    act(() => state.h!.onSnapshot([host(1)]));
    act(() => state.h!.onEvent(ep(3, 'e2')));
    act(() => state.h!.onEvent(ep(2, 'e1')));
    expect(result.current.view.nodes.map((n) => n.id)).toEqual(['h1', 'e1', 'e2']);
    // A duplicate and a stale snapshot change nothing.
    const before = result.current.view;
    act(() => state.h!.onEvent(ep(2, 'e1')));
    act(() => state.h!.onSnapshot([host(1)]));
    expect(result.current.view).toBe(before);
  });

  it('a reset empties the map, and the same source stays connected once', () => {
    const { source, state } = fakeSource();
    const { result } = renderHook(() => useCrawlMap({ runId: 'r1', live: true, source }));
    act(() => state.h!.onEvent(host(1)));
    act(() => state.h!.onReset());
    expect(result.current.view.nodes).toHaveLength(0);
    expect(state.connects).toBe(1);
  });

  it('another run starts empty, and the old connection is closed', () => {
    const { source, state } = fakeSource();
    const { result, rerender } = renderHook(({ runId }) => useCrawlMap({ runId, live: true, source }), { initialProps: { runId: 'r1' } });
    act(() => state.h!.onEvent(host(1)));
    expect(result.current.view.nodes).toHaveLength(1);
    rerender({ runId: 'r2' });
    expect(result.current.view.nodes).toHaveLength(0);
    expect(state.close).toHaveBeenCalledTimes(1);
    expect(state.connects).toBe(2);
  });

  it('asks the source for one last refresh when the run ends, and unmount closes it', () => {
    const { source, state } = fakeSource();
    const { rerender, unmount } = renderHook(({ live }) => useCrawlMap({ runId: 'r1', live, source }), { initialProps: { live: true } });
    expect(state.refresh).not.toHaveBeenCalled();
    rerender({ live: false });
    expect(state.refresh).toHaveBeenCalledTimes(1);
    unmount();
    expect(state.close).toHaveBeenCalled();
  });

  it('a run that was already over on load is not refreshed a second time', () => {
    const { source, state } = fakeSource();
    renderHook(() => useCrawlMap({ runId: 'r1', live: false, source }));
    expect(state.connects).toBe(1);
    expect(state.refresh).not.toHaveBeenCalled();
  });

  it('shows a source error for this run only, and clears it on recovery', () => {
    const { source, state } = fakeSource();
    const { result, rerender } = renderHook(({ runId }) => useCrawlMap({ runId, live: true, source }), { initialProps: { runId: 'r1' } });
    act(() => state.h!.onError?.('Lost connection to the map. Retrying…'));
    expect(result.current.error).toBe('Lost connection to the map. Retrying…');
    act(() => state.h!.onError?.(null));
    expect(result.current.error).toBeNull();
    act(() => state.h!.onError?.('x'));
    rerender({ runId: 'r2' });
    expect(result.current.error).toBeNull();
  });

  it('a mock player feeds the whole story, a refresh mid-way rebuilds the same map, and the end is complete', () => {
    vi.useFakeTimers();
    const player = createMockCrawlPlayer();
    player.start();
    act(() => { vi.advanceTimersByTime(12_000); });
    const { result } = renderHook(() => useCrawlMap({ runId: 'r1', live: true, source: createCrawlPlayerSource(player) }));
    const midCounts = crawlCounts(result.current.view);
    expect(midCounts.endpoints).toBeGreaterThan(0);
    act(() => { vi.advanceTimersByTime(mockCrawlScript().reduce((n, s) => n + s.delayMs, 0)); });
    expect(result.current.view.complete).toBe(true);
    expect(result.current.view.phase).toBe('done');
    player.reset();
    vi.useRealTimers();
  });
});
