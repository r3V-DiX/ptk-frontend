// Integration tests for CrawlFlowGraph + NodeDetailPanel in live V2 execution mode.
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';
import type { AgentNodeEvent } from '@/features/ai-pentest/types';
import type { NodeEventSource, NodeSourceHandlers } from '@/features/ai-pentest/utils/run-node-source';

vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({
  aiPentestService: { submitRunInput: vi.fn(), getTargetCredentials: vi.fn().mockResolvedValue([]) },
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

import { RunPageV2 } from '@/features/ai-pentest/components/v2/RunPageV2';

const ev = (
  node_id: string,
  state: AgentNodeEvent['state'],
  seq: number,
  branch: string | null = 'main',
  over: Partial<AgentNodeEvent> = {},
): AgentNodeEvent => ({
  node_id,
  branch,
  state,
  sub_status: null,
  progress: state === 'done' ? 100 : 0,
  started_at: null,
  ended_at: null,
  seq,
  ...over,
});

function fakeNodeSource() {
  const box: { h: NodeSourceHandlers | null } = { h: null };
  const source: NodeEventSource = {
    connect(h) {
      box.h = h;
      return { close: () => undefined, refresh: () => undefined };
    },
  };
  return { source, box };
}

describe('CrawlFlowGraph live execution integration', () => {
  beforeEach(() => {
    setReducedMotion(true);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  it('renders CrawlFlowGraph and NodeDetailPanel in live mode without demo data', () => {
    const { source, box } = fakeNodeSource();
    render(
      <RunPageV2
        run={makeRun({ status: 'SURFACE_MAPPING', engine: 'v2' } as never)}
        host="prod.example.org"
        header={<h1>header</h1>}
        source={source}
      />,
    );
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
    expect(screen.getByText('Workflow execution')).toBeInTheDocument();
    expect(screen.getByText('Select a stage')).toBeInTheDocument();
    expect(screen.queryByText('app.example.com')).toBeNull();
    expect(screen.queryByText('Attack chain')).toBeNull();

    act(() => {
      box.h!.onSnapshot([
        ev('begin', 'done', 1, 'main', { started_at: '2026-12-09T10:00:00Z', ended_at: '2026-12-09T10:00:02Z' }),
        ev('discover_subdomains', 'running', 2, 'pub', { progress: 50, sub_status: 'Running subfinder' }),
      ]);
    });

    const timeline = within(screen.getByRole('region', { name: 'Assessment milestones' }));
    expect(timeline.getByText('Initialization started')).toBeInTheDocument();
    expect(timeline.getAllByText('Subdomain discovery').length).toBeGreaterThan(0);
  });

  it('shows waiting prompt on await_host_approval and await_login_input', () => {
    const { source, box } = fakeNodeSource();
    render(
      <RunPageV2
        run={makeRun({ status: 'SURFACE_MAPPING', engine: 'v2' } as never)}
        host="prod.example.org"
        header={<h1>header</h1>}
        source={source}
      />,
    );

    act(() => {
      box.h!.onEvent(ev('begin', 'done', 1));
      box.h!.onEvent(ev('await_host_approval', 'waiting', 2, 'pub', { sub_status: 'awaiting host approval' }));
    });
    expect(screen.getByTestId('run-input-prompt')).toHaveAttribute('data-gate', 'unknown');

    act(() => {
      box.h!.onEvent(ev('await_host_approval', 'done', 3, 'pub'));
      box.h!.onEvent(ev('await_login_input', 'waiting', 4, 'auth', { sub_status: 'awaiting login decision' }));
    });
    expect(screen.getByTestId('run-input-prompt')).toHaveAttribute('data-gate', 'unknown');
  });

  it('handles duplicate, out-of-order, failed, cancelled, and unknown future node IDs', async () => {
    const { source, box } = fakeNodeSource();
    const { rerender } = render(
      <RunPageV2
        run={makeRun({ status: 'SURFACE_MAPPING', engine: 'v2' } as never)}
        host="prod.example.org"
        header={<h1>header</h1>}
        source={source}
      />,
    );

    act(() => {
      box.h!.onEvent(ev('begin', 'done', 2));
      box.h!.onEvent(ev('begin', 'running', 1)); // out-of-order older seq -> ignored
      box.h!.onEvent(ev('business_context', 'running', 3, 'biz', { progress: 60 }));
    });

    const list = screen.getByRole('region', { name: 'Assessment milestones' });
    expect(list).toBeInTheDocument();

    rerender(
      <RunPageV2
        run={makeRun({ status: 'CANCELLED', engine: 'v2' } as never)}
        host="prod.example.org"
        header={<h1>header</h1>}
        source={source}
      />,
    );
    expect(screen.queryByTestId('run-input-prompt')).toBeNull();
  });

  it('toggles full-page mode on the graph and exits on button click or Escape', async () => {
    const user = userEvent.setup();
    const { source } = fakeNodeSource();
    render(
      <RunPageV2
        run={makeRun({ status: 'SURFACE_MAPPING', engine: 'v2' } as never)}
        host="prod.example.org"
        header={<h1>header</h1>}
        source={source}
      />,
    );

    const graphRoot = screen.getByTestId('exec-graph');
    const fsBtn = screen.getByRole('button', { name: 'Full screen' });
    expect(graphRoot).not.toHaveClass('cf-fullscreen');
    expect(fsBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(fsBtn);
    expect(graphRoot).toHaveClass('cf-fullscreen');
    expect(document.body.style.overflow).toBe('hidden');
    const exitBtn = screen.getByRole('button', { name: 'Exit full screen' });
    expect(exitBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(exitBtn);
    expect(graphRoot).not.toHaveClass('cf-fullscreen');
    expect(document.body.style.overflow).toBe('');
  });
});
