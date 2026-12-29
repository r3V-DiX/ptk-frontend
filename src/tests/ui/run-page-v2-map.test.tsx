// The Workflow / Attack surface map views of the v2 run page.
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';
import type { CrawlEvent } from '@/features/ai-pentest/types';
import type { CrawlEventSource, CrawlSourceHandlers } from '@/features/ai-pentest/utils/crawl-source';
import { applyNodeEvent, EMPTY_NODES, type NodesState } from '@/features/ai-pentest/utils/run-nodes';

const nodesBox = vi.hoisted(() => ({ current: null as NodesState | null }));

vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: { submitRunInput: vi.fn(), getTargetCredentials: vi.fn().mockResolvedValue([]) } }));
vi.mock('@/features/ai-pentest/components/v2/graph/ExecutionGraph', () => ({ ExecutionGraph: () => <div data-testid="exec-graph" /> }));
vi.mock('@/features/ai-pentest/hooks/use-run-nodes', () => ({ useRunNodes: () => ({ nodes: nodesBox.current ?? EMPTY_NODES, error: null, refresh: vi.fn() }) }));
// The real source needs the websocket context; here it is a source that never delivers anything.
vi.mock('@/features/ai-pentest/hooks/use-surface-source', () => ({ useSurfaceSource: () => ({ connect: () => ({ close: () => undefined, refresh: () => undefined }) }) }));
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
  nodesBox.current = null;
  setReducedMotion(true);
  // jsdom has no canvas; the map draws nothing without a context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

describe('RunPageV2 views', () => {
  it('shows Workflow, Overview, Findings, Tests and Activity tabs when no map source is offered (null)', async () => {
    renderPage(null);
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
    const tabs = within(screen.getByRole('tablist', { name: 'Run views' })).getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.replace(/\d+$/, '').trim())).toEqual(['Workflow', 'Overview', 'Findings', 'Tests', 'Activity']);
    expect(screen.queryByTestId('crawl-map')).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: /Findings/ }));
    expect(screen.queryByTestId('exec-graph')).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: 'Workflow' }));
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
  });

  it('with no source given it uses the real one, so the map is offered on a real run', () => {
    renderPage();
    const tabs = within(screen.getByRole('tablist', { name: 'Run views' })).getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.replace(/\d+$/, '').trim())).toContain('Attack surface map');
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

describe('RunPageV2 BusinessContext wiring', () => {
  it('hides BusinessContextPanel while run is early and business_context is null', () => {
    render(<RunPageV2 run={makeRun({ status: 'RUNNING', engine: 'v2', business_context: null } as never)} host="app.example.test" header={<h1>header</h1>} crawlSource={null} />);
    expect(screen.queryByLabelText('Business context summary')).toBeNull();
  });

  it('renders BusinessContextPanel when run.business_context is present', () => {
    const run = makeRun({
      status: 'RUNNING',
      engine: 'v2',
      business_context: {
        schema_version: '1.0',
        observed_facts: {
          target_host: 'app.example.test',
          environment: 'staging',
          approved_hosts: ['app.example.test'],
          endpoint_count: 8,
          endpoint_categories: {},
          configured_auth_roles: ['user'],
          login_outcome: 'SUCCESS',
        },
        application_purpose_analysis: {
          application_purpose: 'B2B portal for order tracking.',
          application_category: 'saas_b2b',
          target_audience: 'Operations',
          confidence: 'high',
          supporting_sources: [],
          unknown_areas: [],
        },
        business_logic_analysis: {
          identified_workflows: [],
          inferred_user_roles: ['user'],
          important_functionality: [],
          sensitive_business_operations: [],
          security_relevant_context: [],
          confidence: 'medium',
          supporting_sources: [],
          unknown_areas: [],
        },
        generated_at: '2026-12-09T10:02:15Z',
      },
    } as never);
    render(<RunPageV2 run={run} host="app.example.test" header={<h1>header</h1>} crawlSource={null} />);
    expect(screen.getByLabelText('Business context summary')).toBeInTheDocument();
    expect(screen.getByText('B2B portal for order tracking.')).toBeInTheDocument();
  });

  it('renders roles, functionality, security-relevant context and unknown areas from business_context', () => {
    const run = makeRun({
      status: 'RUNNING',
      engine: 'v2',
      business_context: {
        schema_version: '1.0',
        observed_facts: { target_host: 'app.example.test', environment: 'staging', approved_hosts: [], endpoint_count: 8, endpoint_categories: {}, configured_auth_roles: [], login_outcome: null },
        application_purpose_analysis: { application_purpose: 'Payments portal.', application_category: 'fintech', target_audience: 'Merchants', confidence: 'high', supporting_sources: [], unknown_areas: ['Webhook retry policy unknown'] },
        business_logic_analysis: {
          identified_workflows: [],
          inferred_user_roles: ['merchant', 'support_agent'],
          important_functionality: ['KYC export'],
          sensitive_business_operations: [],
          security_relevant_context: ['Ticket access may not be tenant-scoped'],
          confidence: 'low',
          supporting_sources: [],
          unknown_areas: ['Admin flows not crawled'],
        },
        generated_at: '2026-12-09T10:02:15Z',
      },
    } as never);
    render(<RunPageV2 run={run} host="app.example.test" header={<h1>header</h1>} crawlSource={null} />);
    expect(screen.getByText('support_agent')).toBeInTheDocument();
    expect(screen.getByText('KYC export')).toBeInTheDocument();
    expect(screen.getByText('Ticket access may not be tenant-scoped')).toBeInTheDocument();
    expect(screen.getByText('Webhook retry policy unknown')).toBeInTheDocument();
    expect(screen.getByText('Admin flows not crawled')).toBeInTheDocument();
    expect(screen.getByText('low confidence')).toBeInTheDocument();
  });

  it('shows Phase 3 warning when business_context is null after analysis nodes finish', () => {
    let state = EMPTY_NODES;
    state = applyNodeEvent(state, { node_id: 'analyze_app_purpose', branch: 'biz', state: 'done', sub_status: null, progress: 100, started_at: null, ended_at: null, seq: 1 });
    state = applyNodeEvent(state, { node_id: 'analyze_business_logic', branch: 'biz', state: 'failed', sub_status: 'failed: llm_lost', progress: 100, started_at: null, ended_at: null, seq: 2 });
    nodesBox.current = state;
    render(<RunPageV2 run={makeRun({ status: 'RUNNING', engine: 'v2', business_context: null } as never)} host="app.example.test" header={<h1>header</h1>} crawlSource={null} />);
    expect(within(screen.getByLabelText('Business context summary')).getByRole('status')).toHaveTextContent(/Business analysis did not produce context/);
  });
});
