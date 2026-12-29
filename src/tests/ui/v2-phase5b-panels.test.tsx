import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EpTestResultsPanel } from '@/features/ai-pentest/components/v2/panels/EpTestResultsPanel';
import { RunInputPrompt } from '@/features/ai-pentest/components/v2/RunInputPrompt';
import { parsePendingInput } from '@/features/ai-pentest/utils/pending-input';
import { mergeRun } from '@/features/ai-pentest/utils/run-events';
import { makeRun } from './fixtures';
import type { EpTestPlan, EpTestResults } from '@/features/ai-pentest/types';

describe('EpTestResultsPanel', () => {
  it('renders live step statuses (done, running, pending, skipped) and scrubbed evidence', () => {
    const plan: EpTestPlan = {
      version: 'v1',
      catalog_version: 'v1',
      endpoint: { id: 'ep:0', key: 'GET:/api/orders', method: 'GET', path: '/api/orders', host: 'api.example.test', category: 'api' },
      state_changing: false,
      steps: [
        { step_id: 'S1', test_id: 'T-BOLA-IDOR', name: 'BOLA check', owasp: 'A01', risk_class: 'safe_proof', risk_reason: 'catalogue' },
        { step_id: 'S2', test_id: 'T-SQLI-ERROR', name: 'SQLi error probe', owasp: 'A03', risk_class: 'safe_proof', risk_reason: 'catalogue' },
        { step_id: 'S3', test_id: 'T-PRIV-ESC', name: 'Privilege escalation', owasp: 'A01', risk_class: 'needs_checkpoint', risk_reason: 'catalogue' },
        { step_id: 'S4', test_id: 'T-SKIPPED', name: 'Skipped check', owasp: 'A05', risk_class: 'needs_checkpoint', risk_reason: 'catalogue' },
      ],
      counts: { safe_proof: 2, needs_checkpoint: 2, total: 4 },
      approval: { decision: 'approve', approved_step_ids: ['S1', 'S2', 'S3'], skipped_step_ids: ['S4'], requires_checkpoint_step_ids: ['S3'] },
    };

    const results: EpTestResults = {
      version: 'v1',
      endpoint: plan.endpoint,
      results: [
        {
          step_id: 'S1',
          test_id: 'T-BOLA-IDOR',
          status: 'executed',
          reason: null,
          request: { method: 'GET', path: '/api/orders/999999', params: {} },
          response: { status_code: 404, snippet: 'Order not found Authorization: Bearer secret_token_12345' },
          timestamp: '2026-12-11T10:00:00Z',
        },
      ],
      stopped_reason: null,
    };

    render(<EpTestResultsPanel plan={plan} results={results} isExecuting />);
    expect(screen.getByText('Test execution & evidence')).toBeInTheDocument();
    expect(screen.getByText('1 / 4 completed')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Skipped')).toBeInTheDocument();
    expect(screen.getByText('/api/orders/999999')).toBeInTheDocument();
    expect(screen.getByText('HTTP 404')).toBeInTheDocument();
    expect(screen.queryByText(/secret_token_12345/)).toBeNull();
  });

  it('handles null, partial, empty, and unknown fields without crashing', () => {
    const { container } = render(<EpTestResultsPanel plan={null} results={null} />);
    expect(container).toBeEmptyDOMElement();

    const empty = { version: 'v1', results: [], stopped_reason: null } as unknown as Record<string, unknown>;
    const { container: c2 } = render(<EpTestResultsPanel plan={null} results={empty} />);
    expect(c2).toBeEmptyDOMElement();

    const partial = {
      extra: true,
      stopped_reason: 'cost_cap_exceeded',
      results: [
        { step_id: 'S9', test_id: 'T-CUSTOM', status: 'weird_status', response: { snippet: 'ok' } },
        null,
      ],
    } as unknown as Record<string, unknown>;
    render(<EpTestResultsPanel plan={null} results={partial} />);
    expect(screen.getByText(/Execution stopped: cost_cap_exceeded/)).toBeInTheDocument();
    expect(screen.getByText('T-CUSTOM')).toBeInTheDocument();
    expect(screen.getByText('ok')).toBeInTheDocument();
  });
});

describe('step_checkpoint pending input & prompt', () => {
  it('shows step details, explains per-step checkpoint, sends exact choice, blocks double submit, and handles rejection', async () => {
    let resolveFirst!: () => void;
    const send = vi
      .fn()
      .mockImplementationOnce(() => new Promise<void>((r) => { resolveFirst = r; }))
      .mockRejectedValueOnce(new Error('Invalid choice'))
      .mockResolvedValueOnce(undefined);
    const onSent = vi.fn();

    const pending = parsePendingInput({
      kind: 'step_checkpoint',
      payload: {
        question: 'Approve execution of checkpointed step S3 (T-PRIV-ESC)?',
        step_id: 'S3',
        test_id: 'T-PRIV-ESC',
        name: 'Privilege escalation check',
        risk_reason: 'state_changing_endpoint',
        endpoint: { id: 'ep:0', method: 'POST', path: '/api/admin/role', host: 'api.example.test', category: 'admin' },
        options: ['approve_step', 'skip_step'],
      },
    });

    const { rerender } = render(
      <RunInputPrompt
        gate="step_checkpoint"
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

    expect(screen.getByText('S3')).toBeInTheDocument();
    expect(screen.getByText('T-PRIV-ESC')).toBeInTheDocument();
    expect(screen.getByText('Privilege escalation check')).toBeInTheDocument();
    expect(screen.getByText(/Asked once per risky step during execution/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Approve this step' }));
    // Double-submit while in-flight is blocked
    await userEvent.click(screen.getByRole('button', { name: 'Skip this step' }));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('run_1', { choice: 'approve_step' });

    resolveFirst();
    await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));

    // Rejection on a fresh prompt -> error shown
    rerender(
      <RunInputPrompt
        gate="step_checkpoint"
        pending={pending}
        runId="run_1"
        instanceId="1b"
        targetId="t_1"
        targetHost="app.example.test"
        endpoints={[]}
        send={send}
        onSent={onSent}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Skip this step' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid choice');

    // Re-ask with new instanceId succeeds
    rerender(
      <RunInputPrompt
        gate="step_checkpoint"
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
    await userEvent.click(screen.getByRole('button', { name: 'Skip this step' }));
    await waitFor(() => expect(send).toHaveBeenCalledWith('run_1', { choice: 'skip_step' }));
  });

  it('handles partial/unknown step_checkpoint payload without crashing', () => {
    const parsed = parsePendingInput({
      kind: 'step_checkpoint',
      payload: {
        extra: 123,
        options: ['approve_step', 'unknown_option'],
      },
    });
    expect(parsed).toEqual({
      kind: 'step_checkpoint',
      question: 'Approve execution of this checkpointed step?',
      step_id: null,
      test_id: null,
      name: null,
      risk_reason: null,
      endpoint: null,
      options: ['approve_step'],
    });
  });

  it('mergeRun preserves ep_test_results across non-detail updates', () => {
    const detailRun = makeRun({
      id: 'r1',
      ep_test_results: { version: 'v1', endpoint: { id: 'ep:0', key: null, method: 'GET', path: '/', host: null, category: null }, results: [], stopped_reason: null },
    } as never);
    const merged = mergeRun(detailRun, makeRun({ id: 'r1', status: 'COMPLETED' }));
    expect(merged.ep_test_results).toEqual(detailRun.ep_test_results);
  });
});
