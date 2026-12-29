import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  EndpointSelectionPrompt,
  type EndpointScopeClient,
} from '@/features/ai-pentest/components/v2/prompts/EndpointSelectionPrompt';
import type { EndpointScopeDraft, OfferedEndpointItem, PendingEndpointChoice } from '@/features/ai-pentest/types';

vi.setConfig({ testTimeout: 15_000 });

function buildMixedSurface(): {
  pendingEndpoints: PendingEndpointChoice[];
  offeredEndpoints: OfferedEndpointItem[];
} {
  const offeredEndpoints: OfferedEndpointItem[] = [];
  for (let i = 0; i < 18; i++) {
    offeredEndpoints.push({
      endpoint_key: `GET:/api/admin/panel/${i}`,
      method: 'GET',
      path: `/api/admin/panel/${i}`,
      category: 'admin',
      sensitivity_score: 5,
      planned_tests: ['authz_check'],
      selectable: true,
      discovered_roles: ['admin'],
      requires_auth: true,
      scope_group: 'admin',
    });
  }
  for (let i = 0; i < 25; i++) {
    offeredEndpoints.push({
      endpoint_key: `GET:/api/user/orders/${i}`,
      method: 'GET',
      path: `/api/user/orders/${i}`,
      category: 'users',
      sensitivity_score: 3,
      planned_tests: ['idor_check'],
      selectable: true,
      discovered_roles: ['user'],
      requires_auth: true,
      scope_group: 'user',
    });
  }
  for (let i = 0; i < 8; i++) {
    offeredEndpoints.push({
      endpoint_key: `POST:/api/user/orders/${i}`,
      method: 'POST',
      path: `/api/user/orders/${i}`,
      category: 'users',
      sensitivity_score: 3,
      planned_tests: ['idor_check'],
      selectable: false,
      reason: 'state_changing_not_allowed',
      discovered_roles: ['user'],
      requires_auth: true,
      scope_group: 'user',
    });
  }
  for (let i = 0; i < 6; i++) {
    offeredEndpoints.push({
      endpoint_key: `GET:/public/catalog/${i}`,
      method: 'GET',
      path: `/public/catalog/${i}`,
      category: 'general',
      sensitivity_score: 1,
      planned_tests: ['info_disclosure'],
      selectable: true,
      discovered_roles: ['unauthenticated'],
      requires_auth: false,
      scope_group: 'public',
    });
  }
  for (let i = 0; i < 4; i++) {
    offeredEndpoints.push({
      endpoint_key: `GET:/assets/app-${i}.js`,
      method: 'GET',
      path: `/assets/app-${i}.js`,
      category: 'static',
      sensitivity_score: 0,
      planned_tests: [],
      selectable: true,
      discovered_roles: ['unauthenticated'],
      requires_auth: false,
      scope_group: 'static',
    });
  }

  // pending_input only carries the top 15 admin endpoints
  const pendingEndpoints: PendingEndpointChoice[] = offeredEndpoints.slice(0, 15).map((o, idx) => ({
    id: `ep:${idx}`,
    key: o.endpoint_key,
    method: o.method,
    path: o.path,
    category: o.category,
    planned_tests: o.planned_tests.join(','),
  }));

  return { pendingEndpoints, offeredEndpoints };
}

describe('EndpointSelectionPrompt with 50+ mixed endpoints', () => {
  it('renders all 61 offered endpoints grouped by Admin/User/Public/Static with search, filters, and limit/cost warnings', async () => {
    const user = userEvent.setup();
    const { pendingEndpoints, offeredEndpoints } = buildMixedSurface();
    const send = vi.fn().mockResolvedValue({});

    const makeDraft = (overrides: Partial<EndpointScopeDraft> = {}): EndpointScopeDraft => ({
      run_id: 'run_large',
      version: 0,
      mode: 'single',
      endpoint_keys: [],
      excluded: [],
      status: 'draft',
      plan_hash: 'hash_large',
      offered_endpoints: offeredEndpoints,
      count: 0,
      max_endpoint_jobs: 40,
      estimate: {
        jobs: 0,
        plan_steps: 0,
        estimated_cost_usd: 0,
        ai_loop_worst_case_usd: 0,
        cap_usd: 2.0,
      },
      security_relevant_keys: offeredEndpoints.slice(0, 10).map((o) => o.endpoint_key),
      ...overrides,
    });

    const scopeClient: EndpointScopeClient = {
      getEndpointScope: vi.fn().mockResolvedValue(makeDraft()),
      putEndpointScope: vi.fn().mockImplementation(async (_runId, payload) =>
        makeDraft({
          version: 1,
          mode: payload.mode,
          endpoint_keys: payload.endpoint_keys,
          count: payload.endpoint_keys.length,
          estimate: {
            jobs: payload.endpoint_keys.length,
            plan_steps: payload.endpoint_keys.length,
            estimated_cost_usd: Number((payload.endpoint_keys.length * 0.015).toFixed(4)),
            ai_loop_worst_case_usd: Number((payload.endpoint_keys.length * 0.06).toFixed(4)),
            cap_usd: 2.0,
          },
        }),
      ),
      approveEndpointScope: vi.fn().mockResolvedValue({
        run_id: 'run_large',
        scope_version: 2,
        mode: 'multiple',
        endpoint_keys: ['GET:/api/user/orders/20'],
        excluded: [],
        status: 'approved',
        plan_hash: 'hash_large',
        count: 1,
        jobs: [],
      }),
    };

    render(
      <EndpointSelectionPrompt
        runId="run_large"
        instanceId="inst_large"
        question="Pick endpoints to test."
        endpoints={pendingEndpoints}
        options={pendingEndpoints.map((e) => e.id)}
        send={send}
        scopeClient={scopeClient}
        multiEndpointEnabled
      />,
    );

    // Wait for offered_endpoints (61 total, not 15) to render across all 4 groups
    const adminGroup = await screen.findByTestId('endpoint-group-admin');
    const userGroup = screen.getByTestId('endpoint-group-user');
    const publicGroup = screen.getByTestId('endpoint-group-public');
    const staticGroup = screen.getByTestId('endpoint-group-static');

    expect(within(adminGroup).getByText('Admin (18)')).toBeInTheDocument();
    expect(within(userGroup).getByText('User (33)')).toBeInTheDocument();
    expect(within(publicGroup).getByText('Public (6)')).toBeInTheDocument();
    expect(within(staticGroup).getByText('Static (4)')).toBeInTheDocument();
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('0 of 61 selected');

    // Filter to User group and search for an endpoint outside top 15
    await user.click(screen.getByTestId('group-filter-user'));
    expect(screen.queryByTestId('endpoint-group-admin')).not.toBeInTheDocument();

    const search = screen.getByPlaceholderText(/Filter by path, method, category, or role/i);
    await user.type(search, '/api/user/orders/20');
    expect(screen.getByText('/api/user/orders/20')).toBeInTheDocument();

    // Select the user endpoint outside top 15 and clear search
    await user.click(screen.getByRole('checkbox', { name: /\/api\/user\/orders\/20/i }));
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('1 of 61 selected');

    await user.clear(search);
    await user.click(screen.getByRole('button', { name: /All \(61\)/i }));

    // Select All selects all 53 selectable endpoints (excludes the 8 POST state-changing endpoints),
    // triggering both the max_endpoint_jobs (40) warning, disabling Confirm, and the cost-cap ($2.00) warning.
    await user.click(screen.getByRole('checkbox', { name: /^select all$/i }));
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('53 of 61 selected (max 40)');
    expect(await screen.findByTestId('job-limit-warning')).toHaveTextContent(
      'You have selected 53 endpoints. Maximum allowed: 40. Please deselect 13 endpoints to continue.',
    );
    expect(screen.getByRole('button', { name: /Confirm 53 endpoints/i })).toBeDisabled();
    expect(await screen.findByTestId('cost-cap-warning')).toHaveTextContent('budget_exceeded');
  });

  it('enables Confirm within limit and at exact limit, and preserves early selections without re-fetching on rerender', async () => {
    const user = userEvent.setup();
    const { pendingEndpoints, offeredEndpoints } = buildMixedSurface();
    const send = vi.fn().mockResolvedValue({});

    let resolveScope!: (draft: EndpointScopeDraft) => void;
    const scopePromise = new Promise<EndpointScopeDraft>((resolve) => {
      resolveScope = resolve;
    });

    const scopeClient: EndpointScopeClient = {
      getEndpointScope: vi.fn().mockReturnValue(scopePromise),
      putEndpointScope: vi.fn().mockResolvedValue({
        run_id: 'run_race',
        version: 1,
        mode: 'multiple',
        endpoint_keys: [],
        excluded: [],
        status: 'draft',
        plan_hash: 'hash_race',
        max_endpoint_jobs: 40,
      }),
      approveEndpointScope: vi.fn().mockResolvedValue({
        run_id: 'run_race',
        scope_version: 2,
        mode: 'multiple',
        endpoint_keys: [],
        excluded: [],
        status: 'approved',
        plan_hash: 'hash_race',
        count: 1,
        jobs: [],
      }),
    };

    const { rerender } = render(
      <EndpointSelectionPrompt
        runId="run_race"
        instanceId="inst_race"
        question="Pick endpoints to test."
        endpoints={pendingEndpoints}
        options={pendingEndpoints.map((e) => e.id)}
        send={send}
        scopeClient={scopeClient}
        multiEndpointEnabled
      />,
    );

    // User selects an endpoint BEFORE getEndpointScope resolves
    await user.click(screen.getByRole('checkbox', { name: new RegExp(pendingEndpoints[0].path, 'i') }));

    // Resolve getEndpointScope with 40 security-relevant keys (exact limit) and empty draft
    resolveScope({
      run_id: 'run_race',
      version: 0,
      mode: 'single',
      endpoint_keys: [],
      excluded: [],
      status: 'draft',
      plan_hash: 'hash_race',
      offered_endpoints: offeredEndpoints,
      count: 0,
      max_endpoint_jobs: 40,
      security_relevant_keys: offeredEndpoints.filter((o) => o.selectable !== false).slice(0, 40).map((o) => o.endpoint_key),
    });

    await screen.findByTestId('endpoint-group-admin');
    // Early selection is preserved
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('1 of 61 selected (max 40)');
    expect(screen.queryByTestId('job-limit-warning')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirm endpoint/i })).toBeEnabled();

    // Parent rerender with new array references must NOT re-fetch getEndpointScope
    rerender(
      <EndpointSelectionPrompt
        runId="run_race"
        instanceId="inst_race"
        question="Pick endpoints to test."
        endpoints={[...pendingEndpoints]}
        options={pendingEndpoints.map((e) => e.id)}
        send={send}
        scopeClient={scopeClient}
        multiEndpointEnabled
      />,
    );
    expect(scopeClient.getEndpointScope).toHaveBeenCalledTimes(1);

    // Exact-limit selection (40 of 40) enables Confirm and shows no warning
    await user.click(screen.getByTestId('select-security-relevant'));
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('40 of 61 selected (max 40)');
    expect(screen.queryByTestId('job-limit-warning')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirm 40 endpoints/i })).toBeEnabled();
  });

  it('paginates 3,541 offered endpoints to <=100 DOM rows per page, searches the full list, and enforces the 40 limit', async () => {
    const user = userEvent.setup();
    const total = 3541;
    const offered3541: OfferedEndpointItem[] = Array.from({ length: total }, (_, i) => {
      const method = i % 5 === 0 ? 'POST' : 'GET';
      const path = i === 3540 ? '/api/final-needle-3540' : `/api/v1/resource/${i}`;
      return {
        endpoint_key: `${method}:${path}`,
        method,
        path,
        category: i < 50 ? 'admin' : 'user',
        sensitivity_score: 50,
        planned_tests: ['T-BOLA-OBJ'],
        selectable: method === 'GET',
        reason: method === 'GET' ? null : 'state_changing_not_allowed',
        discovered_roles: ['user'],
        requires_auth: true,
        scope_group: i < 50 ? 'admin' : 'user',
      };
    });

    const send = vi.fn().mockResolvedValue({});
    const scopeClient: EndpointScopeClient = {
      getEndpointScope: vi.fn().mockResolvedValue({
        run_id: 'run_3541',
        version: 0,
        mode: 'single',
        endpoint_keys: [],
        excluded: [],
        status: 'draft',
        plan_hash: 'hash_3541',
        offered_endpoints: offered3541,
        count: 0,
        max_endpoint_jobs: 40,
      }),
      putEndpointScope: vi.fn().mockResolvedValue({
        run_id: 'run_3541',
        version: 1,
        mode: 'multiple',
        endpoint_keys: [],
        excluded: [],
        status: 'draft',
        plan_hash: 'hash_3541',
        max_endpoint_jobs: 40,
      }),
      approveEndpointScope: vi.fn().mockResolvedValue({
        run_id: 'run_3541',
        scope_version: 2,
        mode: 'single',
        endpoint_keys: [],
        excluded: [],
        status: 'approved',
        plan_hash: 'hash_3541',
        count: 1,
        jobs: [],
      }),
    };

    render(
      <EndpointSelectionPrompt
        runId="run_3541"
        instanceId="inst_3541"
        question="Select endpoints to test."
        endpoints={[]}
        options={[]}
        send={send}
        scopeClient={scopeClient}
        multiEndpointEnabled
      />,
    );

    const pagination = await screen.findByTestId('endpoint-pagination');
    expect(pagination).toHaveTextContent('Showing 1–100 of 3541 (Page 1 of 36)');
    // At most 100 endpoint rows rendered in the DOM (plus Select All + Selectable only checkboxes)
    const renderedCheckboxes = screen.getAllByRole('checkbox');
    expect(renderedCheckboxes.length).toBeLessThanOrEqual(105);

    // Navigate to Page 2
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByTestId('endpoint-pagination')).toHaveTextContent('Showing 101–200 of 3541 (Page 2 of 36)');

    // Search finds item #3540 from the full 3,541-endpoint list and resets to Page 1
    const search = screen.getByPlaceholderText(/Filter by path, method, category, or role/i);
    fireEvent.change(search, { target: { value: 'final-needle-3540' } });
    expect(screen.getByText('/api/final-needle-3540')).toBeInTheDocument();
    expect(screen.queryByTestId('endpoint-pagination')).not.toBeInTheDocument();

    // Clear search, filter by GET, and Select All -> exceeds 40 limit, Confirm disabled
    fireEvent.change(search, { target: { value: '' } });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by HTTP method' }), 'GET');
    await user.click(screen.getByRole('checkbox', { name: /^select all$/i }));
    expect(await screen.findByTestId('job-limit-warning')).toHaveTextContent('Maximum allowed: 40');
    expect(screen.getByRole('button', { name: /Confirm \d+ endpoints/i })).toBeDisabled();

    // Deselect All clears all selections and persists empty endpoint_keys
    await user.click(screen.getByRole('button', { name: 'Deselect All' }));
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('0 of 3541 selected (max 40)');
    expect(scopeClient.putEndpointScope).toHaveBeenLastCalledWith(
      'run_3541',
      expect.objectContaining({ endpoint_keys: [] }),
    );

    // Select 2 endpoints, remove 1 via the summary chip Remove button, and Confirm the remaining 1
    await user.click(screen.getByRole('checkbox', { name: /\/api\/v1\/resource\/1(?!\d)/i }));
    await user.click(screen.getByRole('checkbox', { name: /\/api\/v1\/resource\/2(?!\d)/i }));
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('2 of 3541 selected (max 40)');
    await user.click(screen.getByRole('button', { name: 'Remove GET /api/v1/resource/1' }));
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('1 of 3541 selected (max 40)');

    await user.click(screen.getByRole('button', { name: /Confirm endpoint/i }));
    await waitFor(() => expect(scopeClient.approveEndpointScope).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  });
});
