import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EpDependencyMapPanel } from '@/features/ai-pentest/components/v2/panels/EpDependencyMapPanel';
import { EpTestPlanPanel } from '@/features/ai-pentest/components/v2/panels/EpTestPlanPanel';
import { RunInputPrompt } from '@/features/ai-pentest/components/v2/RunInputPrompt';
import { CrawlList } from '@/features/ai-pentest/components/v2/crawl/CrawlList';
import { describeCrawlNode } from '@/features/ai-pentest/components/v2/crawl/crawl-labels';
import { applyCrawlEvent, crawlView, EMPTY_CRAWL } from '@/features/ai-pentest/utils/crawl-map';
import { parsePendingInput } from '@/features/ai-pentest/utils/pending-input';
import { mergeRun } from '@/features/ai-pentest/utils/run-events';
import { parseSurfaceSnapshot } from '@/features/ai-pentest/utils/surface-source';
import { makeRun } from './fixtures';
import type { EpDependencyMap, EpTestPlan } from '@/features/ai-pentest/types';

describe('EpDependencyMapPanel', () => {
  it('renders auth state, params, state-changing, linked endpoints, and looks clean with empty cookie/header names', () => {
    const depMap: EpDependencyMap = {
      version: 'v1',
      endpoint: { id: 'ep:0', key: 'POST:/api/orders', method: 'POST', path: '/api/orders', host: 'api.example.test', category: 'payment' },
      auth: { requires_auth: true, state: 'authenticated', roles_seen: ['user', 'admin'], challenge_statuses: [401], session_available: true },
      params: {
        path: ['id'],
        query: [{ name: 'dry_run', required: false, data_type: 'boolean' }],
        body: [{ name: 'amount', type: 'number' }],
      },
      state_changing: true,
      linked_endpoints: [{ key: 'GET:/api/orders', method: 'GET', path: '/api/orders', relation: 'same_path_other_method' }],
      linked_pages: [],
      cookie_names: [],
      header_names: [],
      depends_on: ['AUTH_STATE', 'STATE_CHANGING'],
    };

    render(<EpDependencyMapPanel dependencyMap={depMap} />);
    expect(screen.getByText('Endpoint dependency map')).toBeInTheDocument();
    expect(screen.getByText('State-changing: Yes')).toBeInTheDocument();
    expect(screen.getByText('api.example.test')).toBeInTheDocument();
    expect(screen.getByText('authenticated')).toBeInTheDocument();
    expect(screen.getByText('path:id')).toBeInTheDocument();
    expect(screen.getByText('query:dry_run')).toBeInTheDocument();
    expect(screen.getByText('body:amount')).toBeInTheDocument();
    expect(screen.getByText('same path other method')).toBeInTheDocument();
    expect(screen.queryByText(/Cookies:/)).toBeNull();
    expect(screen.queryByText(/Headers:/)).toBeNull();
  });

  it('handles null, partial, and unknown fields without crashing', () => {
    const { container } = render(<EpDependencyMapPanel dependencyMap={null} />);
    expect(container).toBeEmptyDOMElement();

    const partial = {
      extra_field: 'ignored',
      state_changing: false,
      endpoint: { path: '/health', method: 'GET' },
      params: { query: [{ name: 'v' }, null] },
    } as unknown as Record<string, unknown>;
    render(<EpDependencyMapPanel dependencyMap={partial} />);
    expect(screen.getByText('State-changing: No')).toBeInTheDocument();
    expect(screen.getByText('query:v')).toBeInTheDocument();
  });
});

describe('EpTestPlanPanel', () => {
  it('renders steps clearly marked as safe_proof or needs_checkpoint', () => {
    const plan: EpTestPlan = {
      version: 'v1',
      catalog_version: 'v1',
      endpoint: { id: 'ep:0', key: 'GET:/api/orders', method: 'GET', path: '/api/orders', host: 'api.example.test', category: 'api' },
      state_changing: false,
      steps: [
        { step_id: 'S1', test_id: 'A01_BOLA', name: 'BOLA check', owasp: 'A01', risk_class: 'safe_proof', risk_reason: 'catalogue' },
        { step_id: 'S2', test_id: 'A03_SQLI', name: 'SQLi probe', owasp: 'A03', risk_class: 'needs_checkpoint', risk_reason: 'catalogue' },
      ],
      counts: { safe_proof: 1, needs_checkpoint: 1, total: 2 },
      approval: { decision: 'skip_risky', approved_step_ids: ['S1'], skipped_step_ids: ['S2'], requires_checkpoint_step_ids: [] },
    };

    render(<EpTestPlanPanel plan={plan} />);
    expect(screen.getByText('Endpoint test plan')).toBeInTheDocument();
    expect(screen.getByText('1 safe_proof · 1 needs_checkpoint')).toBeInTheDocument();
    expect(screen.getByText('Decision: skip_risky')).toBeInTheDocument();
    expect(screen.getByText('safe_proof')).toBeInTheDocument();
    expect(screen.getByText('needs_checkpoint')).toBeInTheDocument();
  });

  it('handles null, partial, and unknown fields without crashing', () => {
    const { container } = render(<EpTestPlanPanel plan={null} />);
    expect(container).toBeEmptyDOMElement();

    const partial = {
      unknown: 123,
      steps: [{ test_id: 'T1', risk_class: 'unexpected_value' }, null],
    } as unknown as Record<string, unknown>;
    render(<EpTestPlanPanel plan={partial} />);
    expect(screen.getByText('T1')).toBeInTheDocument();
    expect(screen.getByText('needs_checkpoint')).toBeInTheDocument();
  });
});

describe('safe_proof_approval pending input & prompt', () => {
  it('shows risky steps, option meanings, blocks double submit, and handles rejection/re-ask', async () => {
    let resolveFirst!: () => void;
    const send = vi
      .fn()
      .mockImplementationOnce(() => new Promise<void>((r) => { resolveFirst = r; }))
      .mockRejectedValueOnce(new Error('Invalid choice'))
      .mockResolvedValueOnce(undefined);
    const onSent = vi.fn();

    const pending = parsePendingInput({
      kind: 'safe_proof_approval',
      payload: {
        question: 'Approve the test plan for the selected endpoint?',
        endpoint: { id: 'ep:0', method: 'POST', path: '/api/pay', host: 'pay.example.test', category: 'payment' },
        safe_proof_tests: ['A01_SAFE_CHECK'],
        needs_checkpoint_tests: ['A03_SQLI_MUTATION', 'A01_PRIV_ESC'],
        counts: { safe_proof: 1, needs_checkpoint: 2 },
        options: ['approve', 'reject', 'skip_risky'],
      },
    });

    const { rerender } = render(
      <RunInputPrompt
        gate="safe_proof_approval"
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

    expect(screen.getByText('pay.example.test')).toBeInTheDocument();
    expect(screen.getByText('A03_SQLI_MUTATION')).toBeInTheDocument();
    expect(screen.getByText('A01_PRIV_ESC')).toBeInTheDocument();
    expect(screen.getByText(/Run the safe steps; risky steps will still stop and ask you again before they run\./)).toBeInTheDocument();
    expect(screen.getByText(/Run only the safe steps; risky steps never run\./)).toBeInTheDocument();
    expect(screen.getByText(/Stop, run nothing\./)).toBeInTheDocument();

    const skipBtn = screen.getByRole('button', { name: 'Skip risky' });
    await userEvent.click(skipBtn);
    // Double-submit while in-flight is blocked
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('run_1', { choice: 'skip_risky' });

    resolveFirst();
    await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));

    // Rejection -> error shown, prompt remains usable
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid choice');

    // Re-ask with new instanceId succeeds
    rerender(
      <RunInputPrompt
        gate="safe_proof_approval"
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
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await waitFor(() => expect(send).toHaveBeenCalledWith('run_1', { choice: 'reject' }));
  });
});

describe('endpoint host in surface & mergeRun Phase 5 fields', () => {
  it('preserves endpoint host when present and works when host is missing', () => {
    const snap = parseSurfaceSnapshot({
      seq: 5,
      phase: 'DEPENDENCY',
      hosts: [{ host: 'app.example.test', kind: 'target' }],
      endpoints: [
        { key: 'GET:/with-host', method: 'GET', path: '/with-host', host: 'api.example.test', response_status_codes: [200] },
        { key: 'GET:/no-host', method: 'GET', path: '/no-host', response_status_codes: [200] },
      ],
    });
    let state = EMPTY_CRAWL;
    for (const ev of snap.events) state = applyCrawlEvent(state, ev);
    const view = crawlView(state);
    expect(view.phase).toBe('attack');
    expect(describeCrawlNode(view, 'ep:GET:/with-host', 'app.example.test').rows).toContainEqual(['On host', 'api.example.test']);
    expect(describeCrawlNode(view, 'ep:GET:/no-host', 'app.example.test').rows).toContainEqual(['On host', 'app.example.test']);

    render(<CrawlList view={view} selectedId={null} onSelect={() => undefined} />);
    expect(screen.getByText('api.example.test')).toBeInTheDocument();
  });

  it('mergeRun preserves ep_dependency_map and ep_test_plan across non-detail updates', () => {
    const detailRun = makeRun({
      id: 'r1',
      ep_dependency_map: { version: 'v1', state_changing: false },
      ep_test_plan: { version: 'v1', steps: [] },
    } as never);
    const merged = mergeRun(detailRun, makeRun({ id: 'r1', status: 'COMPLETED' }));
    expect(merged.ep_dependency_map).toEqual(detailRun.ep_dependency_map);
    expect(merged.ep_test_plan).toEqual(detailRun.ep_test_plan);
  });
});
