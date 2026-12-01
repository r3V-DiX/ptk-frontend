import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: {} }));

import { LiveActivityCard } from '@/features/ai-pentest/components/run/LiveActivityCard';
import { RUN_COPY, RUN_LIMITS } from '@/features/ai-pentest/constants/run-page';
import { parseApiTime } from '@/features/ai-pentest/utils/time';
import type { AgentActivityLog } from '@/features/ai-pentest/types';

const log = (id: number, over: Partial<AgentActivityLog> = {}): AgentActivityLog => ({
  id: String(id),
  agent_run_id: 'r',
  timestamp: '2026-01-01T10:00:00',
  phase: 'p',
  log_type: 'thought',
  message: `message ${id}`,
  ...over,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => log(i + 1));
const card = (logs: readonly AgentActivityLog[], isLive = true) => <LiveActivityCard logs={logs} isLive={isLive} onViewAll={() => undefined} />;

/** jsdom has no layout: give the list a 1000px scroll height in a 200px box. */
function withLayout(region: HTMLElement): void {
  Object.defineProperty(region, 'scrollHeight', { configurable: true, value: 1000 });
  Object.defineProperty(region, 'clientHeight', { configurable: true, value: 200 });
}
const scrollTo = (region: HTMLElement, top: number) => {
  region.scrollTop = top;
  fireEvent.scroll(region);
};

describe('Live activity card', () => {
  it('shows only the latest entries', () => {
    render(card(many(RUN_LIMITS.overviewActivity + 6)));
    expect(screen.getAllByText(/^message /)).toHaveLength(RUN_LIMITS.overviewActivity);
    expect(screen.queryByText('message 6')).not.toBeInTheDocument();
    expect(screen.getByText('message 20')).toBeInTheDocument();
  });

  it('reads a naive API timestamp as UTC, 24 hour', () => {
    const { container } = render(card([log(1, { timestamp: '2026-01-01T09:05:07' })]));
    const expected = new Date(parseApiTime('2026-01-01T09:05:07') as number).toLocaleTimeString(undefined, { hour12: false });
    expect(container.querySelector('time')).toHaveTextContent(expected);
  });

  it('shows the empty state while live and when the run has ended', () => {
    const { rerender } = render(card([]));
    expect(screen.getByText(RUN_COPY.waitingForAgent)).toBeInTheDocument();
    rerender(card([], false));
    expect(screen.getByText(RUN_COPY.noActivity)).toBeInTheDocument();
  });

  it('puts endpoints in code chips and plain words around them', () => {
    const { container } = render(card([log(1, { message: 'Testing GET /api/v1/users/{id} and/or more' })]));
    expect([...container.querySelectorAll('code')].map((c) => c.textContent)).toEqual(['GET /api/v1/users/{id}']);
  });

  it('exposes a named, non-live scroll region and a View all button', async () => {
    const onViewAll = vi.fn();
    const { container } = render(<LiveActivityCard logs={many(2)} isLive onViewAll={onViewAll} />);
    expect(screen.getByRole('region', { name: RUN_COPY.liveActivity })).toBeInTheDocument();
    expect(container.querySelector('[aria-live]')).toBeNull();
    await userEvent.setup().click(screen.getByRole('button', { name: RUN_COPY.viewAll }));
    expect(onViewAll).toHaveBeenCalledOnce();
  });

  it('follows the newest row when at the bottom, and keeps its place when scrolled up', () => {
    const { rerender } = render(card(many(3)));
    const region = screen.getByRole('region', { name: RUN_COPY.liveActivity });
    withLayout(region);

    scrollTo(region, 790);
    rerender(card(many(4)));
    expect(region.scrollTop).toBe(1000);

    scrollTo(region, 100);
    rerender(card(many(5)));
    expect(region.scrollTop).toBe(100);
  });

  it('animates only rows that arrive after the card was shown', () => {
    const { container, rerender } = render(card(many(2)));
    expect(container.querySelectorAll('.aip-enter')).toHaveLength(0);
    rerender(card(many(3)));
    expect(container.querySelectorAll('.aip-enter')).toHaveLength(1);
    expect(screen.getByText('message 3').closest('.aip-enter')).not.toBeNull();
    rerender(card(many(3)));
    expect(container.querySelectorAll('.aip-enter')).toHaveLength(1);
  });
});
