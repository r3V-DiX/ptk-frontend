import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ArchitectureMapPanel } from '@/features/ai-pentest/components/v2/panels/ArchitectureMapPanel';
import { EndpointCategoriesPanel } from '@/features/ai-pentest/components/v2/panels/EndpointCategoriesPanel';
import { MasterTestPlanSummaryPanel } from '@/features/ai-pentest/components/v2/panels/MasterTestPlanSummaryPanel';
import { RunInputPrompt } from '@/features/ai-pentest/components/v2/RunInputPrompt';
import { parsePendingInput } from '@/features/ai-pentest/utils/pending-input';
import { mergeRun } from '@/features/ai-pentest/utils/run-events';
import { makeRun } from './fixtures';
import type { ArchitectureMap, EndpointCategories, MasterTestPlan } from '@/features/ai-pentest/types';

describe('ArchitectureMapPanel', () => {
  it('renders components and trust boundaries, and handles empty technologies cleanly', () => {
    const map: ArchitectureMap = {
      target_host: 'app.example.test',
      components: [
        {
          host: 'app.example.test',
          kind: 'target',
          crawled: true,
          technologies: [],
          endpoint_count: 12,
          requires_auth_count: 8,
          categories: ['auth', 'orders'],
        },
        {
          host: 'api.example.test',
          kind: 'discovered',
          crawled: false,
          technologies: ['nginx'],
          endpoint_count: 0,
          requires_auth_count: 0,
          categories: [],
        },
      ],
      trust_boundaries: [
        { name: 'public', hosts: ['app.example.test'] },
        { name: 'authenticated', hosts: ['app.example.test'] },
        { name: 'discovered_external', hosts: ['api.example.test'] },
      ],
    };
    render(<ArchitectureMapPanel architectureMap={map} />);
    expect(screen.getByText('Architecture map')).toBeInTheDocument();
    expect(screen.getAllByText('app.example.test').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('12 endpoints · 8 auth')).toBeInTheDocument();
    expect(screen.getByText('nginx')).toBeInTheDocument();
    expect(screen.getByText('Trust boundaries')).toBeInTheDocument();
    expect(screen.getByText('discovered external')).toBeInTheDocument();
  });

  it('handles null, partial, and unknown fields without crashing', () => {
    const { container } = render(<ArchitectureMapPanel architectureMap={null} />);
    expect(container).toBeEmptyDOMElement();

    const partial = {
      unknown_flag: true,
      components: [{ host: 'partial.example.test', extra: 123 }, null],
      trust_boundaries: [{ name: 'public', hosts: ['partial.example.test', 42] }, null],
    } as unknown as Record<string, unknown>;
    render(<ArchitectureMapPanel architectureMap={partial} />);
    expect(screen.getAllByText('partial.example.test').length).toBeGreaterThanOrEqual(1);
  });
});

describe('EndpointCategoriesPanel', () => {
  it('groups endpoints by category and handles null, partial, and unknown values', () => {
    const { container } = render(<EndpointCategoriesPanel categories={null} />);
    expect(container).toBeEmptyDOMElement();

    const cats: EndpointCategories = {
      'GET:/api/orders': 'api',
      'POST:/api/login': 'auth',
      'GET:/api/users': 'users',
    };
    render(<EndpointCategoriesPanel categories={cats} />);
    expect(screen.getByText('Endpoint categories')).toBeInTheDocument();
    expect(screen.getByText('3 endpoints · 3 categories')).toBeInTheDocument();
    expect(screen.getByText('GET:/api/orders')).toBeInTheDocument();
  });

  it('handles unknown/malformed category values without crashing', () => {
    const malformed = {
      'GET:/health': 123,
      '': 'ignored',
    } as unknown as Record<string, unknown>;
    render(<EndpointCategoriesPanel categories={malformed} />);
    expect(screen.getByText('general')).toBeInTheDocument();
    expect(screen.getByText('GET:/health')).toBeInTheDocument();
  });
});

describe('MasterTestPlanSummaryPanel', () => {
  it('renders test ids grouped by category and handles null/partial/unknown fields', () => {
    const { container } = render(<MasterTestPlanSummaryPanel plan={null} />);
    expect(container).toBeEmptyDOMElement();

    const plan: MasterTestPlan = {
      catalog_version: 'v1',
      categories: {
        auth: ['A07_BRUTE_FORCE', 'A07_SESSION_FIXATION'],
        api: ['A01_BOLA_IDOR'],
      },
    };
    render(<MasterTestPlanSummaryPanel plan={plan} />);
    expect(screen.getByText('Master test plan')).toBeInTheDocument();
    expect(screen.getByText('3 planned checks · v1')).toBeInTheDocument();
    expect(screen.getByText('A07_BRUTE_FORCE')).toBeInTheDocument();
    expect(screen.getByText('A01_BOLA_IDOR')).toBeInTheDocument();
  });

  it('handles partial and unknown fields without crashing', () => {
    const partial = {
      extra: 'ignored',
      categories: {
        admin: ['A01_PRIV_ESC', 999],
        empty: 'not-an-array',
      },
    } as unknown as Record<string, unknown>;
    render(<MasterTestPlanSummaryPanel plan={partial} />);
    expect(screen.getByText('A01_PRIV_ESC')).toBeInTheDocument();
    expect(screen.queryByText('empty')).toBeNull();
  });
});

describe('endpoint_selection pending input & picker', () => {
  it('parses endpoint_selection payload and rejects malformed entries', () => {
    const parsed = parsePendingInput({
      kind: 'endpoint_selection',
      payload: {
        question: 'Pick one endpoint.',
        endpoints: [
          { id: 'ep:0', method: 'POST', path: '/api/pay', category: 'payment', planned_tests: 'T1,T2' },
          { id: 'bad id with spaces', method: 'GET', path: '/skip', category: 'general', planned_tests: '' },
          null,
        ],
        options: ['ep:0', 'bad id'],
      },
    });
    expect(parsed).toEqual({
      kind: 'endpoint_selection',
      question: 'Pick one endpoint.',
      endpoints: [{ id: 'ep:0', method: 'POST', path: '/api/pay', category: 'payment', planned_tests: 'T1,T2' }],
      options: ['ep:0'],
    });
  });

  it('filters endpoints, sends exact {choice:"ep:<n>"}, handles double-submit and rejection re-ask', async () => {
    let resolveFirst!: () => void;
    const send = vi
      .fn()
      .mockImplementationOnce(() => new Promise<void>((r) => { resolveFirst = r; }))
      .mockRejectedValueOnce(new Error('Invalid choice'))
      .mockResolvedValueOnce(undefined);
    const onSent = vi.fn();

    const endpoints = Array.from({ length: 16 }, (_, i) => ({
      id: `ep:${i}`,
      method: i === 0 ? 'POST' : 'GET',
      path: i === 0 ? '/api/checkout' : `/api/item-${i}`,
      category: i === 0 ? 'payment' : 'api',
      planned_tests: i === 0 ? 'T_PAY_1,T_PAY_2' : 'T_API_1',
    }));

    const pending = parsePendingInput({
      kind: 'endpoint_selection',
      payload: {
        question: 'Pick exactly one endpoint to focus the next stage on.',
        endpoints,
        options: endpoints.map((e) => e.id),
      },
    });

    const { rerender } = render(
      <RunInputPrompt
        gate="endpoint_selection"
        pending={pending}
        runId="run_1"
        instanceId="1"
        targetId="t_1"
        targetHost="app.example.test"
        endpoints={[]}
        send={send}
        onSent={onSent}
      />,
    );

    expect(screen.getByText('Showing 15 of 16 endpoints.')).toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText(/Filter by path/), 'checkout');
    expect(screen.getByText('/api/checkout')).toBeInTheDocument();
    expect(screen.queryByText('/api/item-1')).toBeNull();

    await userEvent.click(screen.getByRole('radio', { name: /\/api\/checkout/ }));
    const confirmBtn = screen.getByRole('button', { name: 'Confirm endpoint' });
    await userEvent.click(confirmBtn);
    // Second click while in-flight must be ignored (double-submit safe)
    await userEvent.click(confirmBtn);

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('run_1', { choice: 'ep:0' });

    resolveFirst();
    await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));

    // Rejection / re-ask: next attempt fails with error, then allows re-trying
    await userEvent.click(screen.getByRole('button', { name: 'Confirm endpoint' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid choice');

    // Re-ask with new instanceId starts unlocked and succeeds
    rerender(
      <RunInputPrompt
        gate="endpoint_selection"
        pending={pending}
        runId="run_1"
        instanceId="2"
        targetId="t_1"
        targetHost="app.example.test"
        endpoints={[]}
        send={send}
        onSent={onSent}
      />,
    );
    await userEvent.click(screen.getByRole('radio', { name: /\/api\/checkout/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm endpoint' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(3));
  });

  it('mergeRun preserves Phase 4b detail fields when non-detail updates arrive', () => {
    const detailRun = makeRun({
      id: 'r1',
      architecture_map: { target_host: 'app.example.test', components: [], trust_boundaries: [] },
      endpoint_categories: { 'GET:/': 'general' },
      master_test_plan: { catalog_version: 'v1', categories: { general: ['T1'] } },
    } as never);
    const nonDetailUpdate = makeRun({ id: 'r1', status: 'COMPLETED' });
    const merged = mergeRun(detailRun, nonDetailUpdate);
    expect(merged.architecture_map).toEqual(detailRun.architecture_map);
    expect(merged.endpoint_categories).toEqual(detailRun.endpoint_categories);
    expect(merged.master_test_plan).toEqual(detailRun.master_test_plan);
  });
});
