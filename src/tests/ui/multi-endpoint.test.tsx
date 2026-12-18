// Path: src/tests/ui/multi-endpoint.test.tsx
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EndpointSelectionPrompt, type EndpointScopeClient } from '@/features/ai-pentest/components/v2/prompts/EndpointSelectionPrompt';
import { EndpointJobsPanel } from '@/features/ai-pentest/components/v2/panels/EndpointJobsPanel';
import { AiLoopPanel } from '@/features/ai-pentest/components/v2/panels/AiLoopPanel';
import { FinalReportView } from '@/features/ai-pentest/components/v2/panels/FinalReportView';
import { EpFindingsPanel } from '@/features/ai-pentest/components/v2/panels/EpFindingsPanel';
import type { EndpointJobItem, PendingEndpointChoice } from '@/features/ai-pentest/types';
import type { NodeView } from '@/features/ai-pentest/utils/run-nodes';

const ENDPOINTS: PendingEndpointChoice[] = [
  { id: 'GET:/api/v1/users', key: 'GET:/api/v1/users', method: 'GET', path: '/api/v1/users', category: 'api', planned_tests: 'T-BOLA-IDOR' },
  { id: 'POST:/api/v1/orders', key: 'POST:/api/v1/orders', method: 'POST', path: '/api/v1/orders', category: 'api', planned_tests: 'T-AUTHZ' },
  { id: 'GET:/api/v1/health', key: 'GET:/api/v1/health', method: 'GET', path: '/api/v1/health', category: 'general', planned_tests: 'T-SECMISCONFIG-HEADERS' },
];

describe('Multi-endpoint selection & progress UI', () => {
  it('restores persisted draft on load, persists changes, shows API estimate, and submits scope:vN', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue({});
    const scopeClient: EndpointScopeClient = {
      getEndpointScope: vi.fn().mockResolvedValue({
        version: 2,
        mode: 'multiple',
        endpoint_keys: ['GET:/api/v1/users', 'POST:/api/v1/orders'],
        estimate: { jobs: 2, plan_steps: 6, estimated_cost_usd: 0.42, cap_usd: 2.0 },
      }),
      putEndpointScope: vi.fn().mockResolvedValue({
        version: 3,
        mode: 'all',
        endpoint_keys: ['GET:/api/v1/users', 'POST:/api/v1/orders', 'GET:/api/v1/health'],
        estimate: { jobs: 3, plan_steps: 9, estimated_cost_usd: 0.63, cap_usd: 2.0 },
      }),
      approveEndpointScope: vi.fn().mockResolvedValue({
        scope_version: 4,
        count: 3,
        plan_hash: 'hash_abc',
        jobs: [],
        estimate: { jobs: 3, plan_steps: 9, estimated_cost_usd: 0.63, cap_usd: 2.0 },
      }),
    };

    render(
      <EndpointSelectionPrompt
        runId="arun_multi"
        instanceId="inst_1"
        question="Select endpoints to assess."
        endpoints={ENDPOINTS}
        options={[]}
        send={send}
        scopeClient={scopeClient}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('2 of 3 selected');
    });
    expect(screen.getByTestId('scope-estimate')).toHaveTextContent('2 jobs');
    expect(screen.getByTestId('scope-estimate')).toHaveTextContent('$0.42');

    // Select All persists via PUT and updates estimate
    await user.click(screen.getByRole('checkbox', { name: /select all/i }));
    await waitFor(() => {
      expect(scopeClient.putEndpointScope).toHaveBeenCalledWith('arun_multi', {
        mode: 'all',
        endpoint_keys: ['GET:/api/v1/users', 'POST:/api/v1/orders', 'GET:/api/v1/health'],
        approval_mode: 'per_job',
      });
    });

    // Submit freezes scope via approve and sends scope:v4
    await user.click(screen.getByRole('button', { name: /confirm 3 endpoints/i }));
    await waitFor(() => {
      expect(scopeClient.approveEndpointScope).toHaveBeenCalledWith('arun_multi', {
        mode: 'all',
        endpoint_keys: ['GET:/api/v1/users', 'POST:/api/v1/orders', 'GET:/api/v1/health'],
        approval_mode: 'per_job',
      });
      expect(send).toHaveBeenCalledWith('arun_multi', { choice: 'scope:v4' });
    });
  });

  it('hides estimate when API does not provide one', () => {
    const scopeClient: EndpointScopeClient = {
      getEndpointScope: vi.fn().mockResolvedValue({ version: 1, mode: 'single', endpoint_keys: [] }),
      putEndpointScope: vi.fn().mockResolvedValue({ version: 1, mode: 'single', endpoint_keys: [] }),
      approveEndpointScope: vi.fn().mockResolvedValue({ scope_version: 1, count: 1, jobs: [] }),
    };
    render(
      <EndpointSelectionPrompt
        runId="arun_no_est"
        instanceId="inst_1"
        question="Select endpoints."
        endpoints={ENDPOINTS}
        options={[]}
        send={vi.fn()}
        scopeClient={scopeClient}
      />,
    );
    expect(screen.queryByTestId('scope-estimate')).toBeNull();
  });

  it('renders EndpointJobsPanel with status chips, overall X of N, per-job steps, skip reason, retry and cancel', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn().mockResolvedValue({});
    const onCancel = vi.fn().mockResolvedValue({});
    const jobs: EndpointJobItem[] = [
      {
        job_id: 'job_1',
        endpoint_key: 'GET:/api/v1/users',
        position: 1,
        status: 'completed',
        findings_count: 2,
        cost_usd: 0.15,
      },
      {
        job_id: 'job_2',
        endpoint_key: 'POST:/api/v1/orders',
        position: 2,
        status: 'running',
        current_step: 'ep_execute_tests',
        findings_count: 0,
      },
      {
        job_id: 'job_3',
        endpoint_key: 'GET:/api/v1/health',
        position: 3,
        status: 'skipped',
        skip_reason: 'COST_CAP',
      },
    ];
    const views = new Map<string, NodeView>([
      ['job_1.dep', { id: 'job_1.dep', state: 'done', subStatus: null, progress: 1, startedAt: null, endedAt: null, seen: true }],
      ['job_1.plan', { id: 'job_1.plan', state: 'done', subStatus: null, progress: 1, startedAt: null, endedAt: null, seen: true }],
    ]);

    render(
      <EndpointJobsPanel
        jobs={jobs}
        overall={{ done: 2, total: 3 }}
        views={views}
        onRetry={onRetry}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByTestId('endpoint-jobs-overall')).toHaveTextContent('2 of 3');
    expect(screen.getByTestId('job-skip-job_3')).toHaveTextContent('Cost cap reached');

    expect(screen.queryByRole('button', { name: /retry/i })).toBeNull();

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledWith('job_2');
  });

  it('renders AiLoopPanel explicit disabled state when aiLoop is null', () => {
    render(<AiLoopPanel aiLoop={null} />);
    expect(screen.getByText('Disabled')).toBeInTheDocument();
  });

  it('counts CONFIRMED-only verified findings in EpFindingsPanel and renders consolidated FinalReportView', () => {
    render(
      <EpFindingsPanel
        epFindings={{
          findings: [
            { finding_id: 'f1', title: 'SQLi', severity: 'high', verification_status: 'CONFIRMED', verified: true },
            { finding_id: 'f2', title: 'Header', severity: 'low', verification_status: 'DETECTED', verified: true },
          ],
        }}
      />,
    );
    expect(screen.getByText('1 verified')).toBeInTheDocument();
    expect(screen.getByText('SQLi')).toBeInTheDocument();
    expect(screen.queryByText('Header')).toBeNull();

    render(
      <FinalReportView
        report={{
          target: { id: 't1', host: 'api.example.com' },
          endpoints_tested: [
            { job_id: 'job_1', method: 'GET', path: '/api/users', status: 'completed', findings_count: 1 },
            { job_id: 'job_2', method: 'POST', path: '/api/orders', status: 'skipped', skip_reason: 'COST_CAP' },
          ],
          findings_summary: { critical: 0, high: 1, medium: 0, low: 0, info: 0, total: 1, confirmed: 1 },
          coverage: {
            outcome: 'incomplete',
            clean: false,
            counts: {},
            coverage_percent_selected: 50.0,
            coverage_percent_security_relevant: 12.5,
          },
        }}
      />,
    );
    expect(screen.getByText('1 detected · 1 verified')).toBeInTheDocument();
    expect(screen.getByText('COST_CAP')).toBeInTheDocument();
    expect(screen.getByText('50.0%')).toBeInTheDocument();
  });
});
