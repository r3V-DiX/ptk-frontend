// The Workflow / Attack surface map views of the v2 run page.
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';
import type { CrawlEvent } from '@/features/ai-pentest/types';
import type { CrawlEventSource, CrawlSourceHandlers } from '@/features/ai-pentest/utils/crawl-source';
import { EMPTY_NODES } from '@/features/ai-pentest/utils/run-nodes';

vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: { submitRunInput: vi.fn(), getTargetCredentials: vi.fn().mockResolvedValue([]) } }));
vi.mock('@/features/ai-pentest/components/v2/graph/ExecutionGraph', () => ({ ExecutionGraph: () => <div data-testid="exec-graph" /> }));
vi.mock('@/features/ai-pentest/hooks/use-run-nodes', () => ({ useRunNodes: () => ({ nodes: EMPTY_NODES, error: null, refresh: vi.fn() }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/', useSearchParams: () => new URLSearchParams() }));

import { RunPageV2 } from '@/features/ai-pentest/components/v2/RunPageV2';

const host = (seq: number): CrawlEvent => ({ type: 'host', seq, id: 'h1', host: 'app.example.test', ip: null, server: null });
const ep = (seq: number, id: string): CrawlEvent => ({ type: 'endpoint', seq, id, parent_id: 'h1', method: 'GET', path: `/${id}`, status: 200, content_type: null, access: 'public' });

function fakeSource() {
  const box: { h: CrawlSourceHandlers | null } = { h: null };
  const source: CrawlEventSource = { connect: (h) => { box.h = h; return { close: () => undefined, refresh: () => undefined }; } };
  return { source, box };
}

const renderPage = (crawlSource?: CrawlEventSource | null) => render(<RunPageV2 run={makeRun({ status: 'RUNNING', engine: 'v2' } as never)} host="app.example.test" header={<h1>header</h1>} crawlSource={crawlSource} />);

beforeEach(() => {
  setReducedMotion(true);
  // jsdom has no canvas; the map draws nothing without a context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

describe('RunPageV2 views', () => {
  it('shows Workflow, Overview, Findings, Tests and Activity tabs even without a crawl source', async () => {
    renderPage();
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
    const tabs = within(screen.getByRole('tablist', { name: 'Run views' })).getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.replace(/\d+$/, '').trim())).toEqual(['Workflow', 'Overview', 'Findings', 'Tests', 'Activity']);
    expect(screen.queryByTestId('crawl-map')).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: /Findings/ }));
    expect(screen.queryByTestId('exec-graph')).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: 'Workflow' }));
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
  });

  it('with a source it offers Attack surface map alongside the other tabs, starting on the workflow', () => {
    const { source } = fakeSource();
    renderPage(source);
    const tabs = within(screen.getByRole('tablist', { name: 'Run views' })).getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.replace(/\d+$/, '').trim())).toEqual(['Workflow', 'Attack surface map', 'Overview', 'Findings', 'Tests', 'Activity']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
  });

  it('events that arrive while the workflow is showing are already in the map when it opens', async () => {
    const { source, box } = fakeSource();
    renderPage(source);
    act(() => { box.h!.onEvent(host(1)); box.h!.onEvent(ep(2, 'e1')); box.h!.onEvent(ep(3, 'e2')); });
    expect(screen.getByRole('tab', { name: /Attack surface map/ })).toHaveTextContent('3');
    await userEvent.click(screen.getByRole('tab', { name: /Attack surface map/ }));
    expect(screen.getByTestId('crawl-map')).toBeInTheDocument();
    expect(screen.queryByTestId('exec-graph')).toBeNull();
    const counts = within(screen.getByLabelText('What has been found'));
    expect(counts.getByText('Endpoints').parentElement).toHaveTextContent('2');
  });

  it('switching back keeps the workflow, and a source error is shown on the map with a retry', async () => {
    const { source, box } = fakeSource();
    renderPage(source);
    await userEvent.click(screen.getByRole('tab', { name: /Attack surface map/ }));
    act(() => box.h!.onError?.('Lost connection to the map. Retrying…'));
    expect(screen.getByRole('alert')).toHaveTextContent('Lost connection to the map');
    expect(screen.getByRole('button', { name: /Retry/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Workflow' }));
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
  });

  it('a replay (reset) empties the map', async () => {
    const { source, box } = fakeSource();
    renderPage(source);
    act(() => { box.h!.onEvent(host(1)); });
    await userEvent.click(screen.getByRole('tab', { name: /Attack surface map/ }));
    expect(within(screen.getByLabelText('What has been found')).getByText('Hosts').parentElement).toHaveTextContent('1');
    act(() => box.h!.onReset());
    expect(within(screen.getByLabelText('What has been found')).getByText('Hosts').parentElement).toHaveTextContent('0');
  });
});
