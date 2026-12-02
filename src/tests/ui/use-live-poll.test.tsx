// Regression: polling must never stack requests while the previous one is still running.
import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLivePoll } from '@/features/ai-pentest/hooks/use-live-poll';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useLivePoll', () => {
  it('skips ticks while the previous load is still in flight', async () => {
    let finish: () => void = () => {};
    const load = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    renderHook(() => useLivePoll(load, 1000, true));
    await act(async () => { vi.advanceTimersByTime(5000); });
    expect(load).toHaveBeenCalledTimes(1);
    await act(async () => { finish(); });
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not poll when not live', async () => {
    const load = vi.fn(async () => {});
    renderHook(() => useLivePoll(load, 1000, false));
    await act(async () => { vi.advanceTimersByTime(5000); });
    expect(load).not.toHaveBeenCalled();
  });
});
