// Path: src/tests/ui/t9-select-all-and-grouped-checkpoint.test.tsx
// End-to-end UI tests for T9: Select-all / select-security-relevant endpoint scope & grouped step checkpoint approval.
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RunInputPrompt } from '@/features/ai-pentest/components/v2/RunInputPrompt';
import {
  EndpointSelectionPrompt,
  type EndpointScopeClient,
} from '@/features/ai-pentest/components/v2/prompts/EndpointSelectionPrompt';
import type { EndpointScopeDraft, PendingEndpointChoice } from '@/features/ai-pentest/types';
import { parsePendingInput } from '@/features/ai-pentest/utils/pending-input';

const ENDPOINTS: PendingEndpointChoice[] = [
  {
    id: 'GET:/api/admin/users',
    key: 'GET:/api/admin/users',
    method: 'GET',
    path: '/api/admin/users',
    category: 'admin',
    planned_tests: 'T-PRIVESC-VERTICAL, T-FORCED-BROWSE',
  },
  {
    id: 'POST:/api/auth/login',
    key: 'POST:/api/auth/login',
    method: 'POST',
    path: '/api/auth/login',
    category: 'auth',
    planned_tests: 'T-AUTH-BRUTEFORCE',
  },
  {
    id: 'GET:/api/health',
    key: 'GET:/api/health',
    method: 'GET',
    path: '/api/health',
    category: 'static',
    planned_tests: 'T-SECMISCONFIG-HEADERS',
  },
  {
    id: 'POST:/api/admin/delete',
    key: 'POST:/api/admin/delete',
    method: 'POST',
    path: '/api/admin/delete',
    category: 'admin',
    planned_tests: 'T-BOLA-IDOR',
  },
];

function makeDraft(overrides: Partial<EndpointScopeDraft> = {}): EndpointScopeDraft {
  return {
    run_id: 'run_t9',
    version: 1,
    mode: 'single',
    endpoint_keys: [],
    excluded: [],
    status: 'draft',
    plan_hash: 'hash_v1',
    approval_mode: 'per_job',
    count: 0,
    security_relevant_keys: ['GET:/api/admin/users', 'POST:/api/auth/login'],
    offered_endpoints: [
      { endpoint_key: 'GET:/api/admin/users', method: 'GET', path: '/api/admin/users', category: 'admin', sensitivity_score: 90, planned_tests: ['T-PRIVESC-VERTICAL'], selectable: true },
      { endpoint_key: 'POST:/api/auth/login', method: 'POST', path: '/api/auth/login', category: 'auth', sensitivity_score: 80, planned_tests: ['T-AUTH-BRUTEFORCE'], selectable: true },
      { endpoint_key: 'GET:/api/health', method: 'GET', path: '/api/health', category: 'static', sensitivity_score: 0, planned_tests: ['T-SECMISCONFIG-HEADERS'], selectable: true },
      { endpoint_key: 'POST:/api/admin/delete', method: 'POST', path: '/api/admin/delete', category: 'admin', sensitivity_score: 95, planned_tests: ['T-BOLA-IDOR'], selectable: false, reason: 'state_changing_disabled' },
    ],
    ...overrides,
  };
}

describe('T9: EndpointSelectionPrompt select-all & security-relevant flow', () => {
  it('selects security-relevant endpoints, saves draft, approves scope, and submits scope:vN', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue({});
    const onSent = vi.fn();
    const scopeClient: EndpointScopeClient = {
      getEndpointScope: vi.fn().mockResolvedValue(makeDraft()),
      putEndpointScope: vi.fn().mockResolvedValue(makeDraft({ mode: 'multiple', endpoint_keys: ['GET:/api/admin/users', 'POST:/api/auth/login'], count: 2 })),
      approveEndpointScope: vi.fn().mockResolvedValue({
        run_id: 'run_t9',
        scope_version: 3,
        mode: 'multiple',
        endpoint_keys: ['GET:/api/admin/users', 'POST:/api/auth/login'],
        excluded: [],
        status: 'approved',
        plan_hash: 'hash_v1',
        count: 2,
        jobs: [],
      }),
    };

    render(
      <EndpointSelectionPrompt
        runId="run_t9"
        instanceId="inst_1"
        question="Pick endpoints to test."
        endpoints={ENDPOINTS}
        options={ENDPOINTS.map((e) => e.id)}
        send={send}
        onSent={onSent}
        scopeClient={scopeClient}
        multiEndpointEnabled
      />,
    );

    const secBtn = await screen.findByTestId('select-security-relevant');
    expect(secBtn).toHaveTextContent('Select security-relevant (2)');

    await user.click(secBtn);

    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('2 of 4 selected');
    await waitFor(() => {
      expect(scopeClient.putEndpointScope).toHaveBeenCalledWith('run_t9', {
        mode: 'multiple',
        endpoint_keys: ['GET:/api/admin/users', 'POST:/api/auth/login'],
        approval_mode: 'per_job',
      });
    });

    await user.click(screen.getByRole('button', { name: 'Confirm 2 endpoints' }));

    await waitFor(() => {
      expect(scopeClient.approveEndpointScope).toHaveBeenCalledWith('run_t9', {
        mode: 'multiple',
        endpoint_keys: ['GET:/api/admin/users', 'POST:/api/auth/login'],
        approval_mode: 'per_job',
        plan_hash: 'hash_v1',
      });
    });
    expect(send).toHaveBeenCalledWith('run_t9', { choice: 'scope:v3' });
    expect(onSent).toHaveBeenCalledTimes(1);
  });

  it('Select All selects only selectable endpoints and Deselect All clears them', async () => {
    const user = userEvent.setup();
    const scopeClient: EndpointScopeClient = {
      getEndpointScope: vi.fn().mockResolvedValue(makeDraft()),
      putEndpointScope: vi.fn().mockResolvedValue(makeDraft()),
      approveEndpointScope: vi.fn(),
    };

    render(
      <EndpointSelectionPrompt
        runId="run_t9"
        instanceId="inst_2"
        question="Pick endpoints to test."
        endpoints={ENDPOINTS}
        options={ENDPOINTS.map((e) => e.id)}
        send={vi.fn()}
        scopeClient={scopeClient}
        multiEndpointEnabled
      />,
    );

    await screen.findByTestId('select-security-relevant');
    const selectAll = screen.getByRole('checkbox', { name: /select all/i });
    await user.click(selectAll);

    // 4th endpoint has selectable: false, so only 3 are selected
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('3 of 4 selected');

    await user.click(screen.getByRole('button', { name: 'Deselect All' }));
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('0 of 4 selected');
  });
});

function rawGroupedCheckpoint() {
  return {
    kind: 'step_checkpoint',
    payload: {
      kind: 'step_checkpoint',
      question: 'Checkpoint for POST /api/orders: approve the 3 step(s) listed? Approve all, skip all, or skip individual steps (skip_individual:<step_id>.<step_id>).',
      grouped: true,
      checkpoint_steps: [
        'S2 POST /api/orders T-PRIVESC-VERTICAL: role swap',
        'S3 POST /api/orders T-BOLA-IDOR: object swap',
        'S4 POST /api/orders T-MASS-ASSIGNMENT: writes a body',
      ],
      checkpoint_step_ids: ['S2', 'S3', 'S4'],
      counts: { steps: 3 },
      step_id: 'S2',
      test_id: 'T-PRIVESC-VERTICAL',
      name: 'PrivEsc',
      risk_reason: 'role swap',
      endpoint: { id: 'ep:0', method: 'POST', path: '/api/orders', host: 'acme.test', category: 'api' },
      options: ['approve_step', 'skip_step'],
      group_options: ['approve_all', 'skip_all', 'skip_individual:<step_id>.<step_id>'],
      job_id: 'job_1',
    },
  };
}

describe('T9: Grouped StepCheckpointPrompt via parsePendingInput + RunInputPrompt', () => {
  it('parses grouped checkpoint payload and submits approve_all', async () => {
    const user = userEvent.setup();
    const pending = parsePendingInput(rawGroupedCheckpoint());
    expect(pending?.kind).toBe('step_checkpoint');
    if (pending?.kind === 'step_checkpoint') {
      expect(pending.grouped).toBe(true);
      expect(pending.checkpoint_step_ids).toEqual(['S2', 'S3', 'S4']);
      expect(pending.checkpoint_steps).toHaveLength(3);
    }

    const send = vi.fn().mockResolvedValue({});
    const onSent = vi.fn();

    render(
      <RunInputPrompt
        gate="step_checkpoint"
        pending={pending}
        runId="run_t9"
        instanceId="seq_1"
        targetId="tgt_1"
        targetHost="acme.test"
        endpoints={[]}
        send={send}
        onSent={onSent}
      />,
    );

    const groupList = screen.getByTestId('checkpoint-group');
    expect(groupList.querySelectorAll('li')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Skip selected, approve the rest' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Approve all 3 steps' }));
    await waitFor(() => expect(send).toHaveBeenCalledWith('run_t9', { choice: 'approve_all' }));
    expect(onSent).toHaveBeenCalledTimes(1);
  });

  it('submits skip_individual:<step_id> when a subset of steps is checked, and disables partial skip if all are checked', async () => {
    const user = userEvent.setup();
    const pending = parsePendingInput(rawGroupedCheckpoint());
    const send = vi.fn().mockResolvedValue({});

    render(
      <RunInputPrompt
        gate="step_checkpoint"
        pending={pending}
        runId="run_t9"
        instanceId="seq_2"
        targetId="tgt_1"
        targetHost="acme.test"
        endpoints={[]}
        send={send}
      />,
    );

    const partialBtn = screen.getByRole('button', { name: 'Skip selected, approve the rest' });
    expect(partialBtn).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: 'Skip S3' }));
    expect(partialBtn).toBeEnabled();

    // Checking all 3 disables "Skip selected, approve the rest" (must use Skip all instead)
    await user.click(screen.getByRole('checkbox', { name: 'Skip S2' }));
    await user.click(screen.getByRole('checkbox', { name: 'Skip S4' }));
    expect(partialBtn).toBeDisabled();

    // Uncheck S2 and S4 -> only S3 remains checked
    await user.click(screen.getByRole('checkbox', { name: 'Skip S2' }));
    await user.click(screen.getByRole('checkbox', { name: 'Skip S4' }));
    expect(partialBtn).toBeEnabled();

    await user.click(partialBtn);
    await waitFor(() => expect(send).toHaveBeenCalledWith('run_t9', { choice: 'skip_individual:S3' }));
  });

  it('submits skip_all when Skip all is clicked', async () => {
    const user = userEvent.setup();
    const pending = parsePendingInput(rawGroupedCheckpoint());
    const send = vi.fn().mockResolvedValue({});

    render(
      <RunInputPrompt
        gate="step_checkpoint"
        pending={pending}
        runId="run_t9"
        instanceId="seq_3"
        targetId="tgt_1"
        targetHost="acme.test"
        endpoints={[]}
        send={send}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Skip all' }));
    await waitFor(() => expect(send).toHaveBeenCalledWith('run_t9', { choice: 'skip_all' }));
  });
});
