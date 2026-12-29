// Path: src/tests/ui/endpoint-selection-prompt.test.tsx
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EndpointSelectionPrompt } from '@/features/ai-pentest/components/v2/prompts/EndpointSelectionPrompt';
import type { PendingEndpointChoice } from '@/features/ai-pentest/types';

const ENDPOINTS: PendingEndpointChoice[] = [
  { id: 'ep:0', method: 'GET', path: '/api/admin/users', category: 'admin', planned_tests: 'T-PRIVESC-VERTICAL, T-FORCED-BROWSE' },
  { id: 'ep:1', method: 'GET', path: '/api/orders/{id}', category: 'api', planned_tests: 'T-BOLA-IDOR' },
  { id: 'ep:2', method: 'GET', path: '/api/health', category: 'general', planned_tests: 'T-SECMISCONFIG-HEADERS' },
];

describe('EndpointSelectionPrompt', () => {
  it('supports selecting a single endpoint and updates the selected count dynamically', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue({});
    render(
      <EndpointSelectionPrompt
        runId="arun_1"
        instanceId="inst_1"
        question="Pick endpoints to test."
        endpoints={ENDPOINTS}
        options={['ep:0', 'ep:1', 'ep:2']}
        send={send}
      />,
    );

    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('0 of 3 selected');
    const confirmBtn = screen.getByRole('button', { name: /confirm endpoint/i });
    expect(confirmBtn).toBeDisabled();

    const checkboxes = screen.getAllByRole('checkbox');
    // checkboxes[0] is Select All; checkboxes[1..] are endpoints
    await user.click(checkboxes[1]);
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('1 of 3 selected');
    expect(confirmBtn).toBeEnabled();

    await user.click(confirmBtn);
    expect(send).toHaveBeenCalledWith('arun_1', { choice: 'ep:0' });
  });

  it('supports selecting multiple endpoints and toggling Select All', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue({});
    render(
      <EndpointSelectionPrompt
        runId="arun_1"
        instanceId="inst_1"
        question="Pick endpoints to test."
        endpoints={ENDPOINTS}
        options={['ep:0', 'ep:1', 'ep:2']}
        send={send}
      />,
    );

    const selectAll = screen.getByRole('checkbox', { name: /select all/i });
    await user.click(selectAll);
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('3 of 3 selected');
    expect(screen.getByRole('button', { name: /confirm 3 endpoints/i })).toBeEnabled();

    // Uncheck one endpoint -> Select All becomes unchecked, count updates to 2
    await user.click(screen.getByRole('checkbox', { name: /\/api\/orders\/\{id\}/i }));
    expect(selectAll).not.toBeChecked();
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('2 of 3 selected');
    expect(screen.getByRole('button', { name: /confirm 2 endpoints/i })).toBeEnabled();

    // Select All again, then uncheck all via Select All
    await user.click(selectAll);
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('3 of 3 selected');
    await user.click(selectAll);
    expect(screen.getByTestId('selected-endpoint-count')).toHaveTextContent('0 of 3 selected');
    expect(screen.getByRole('button', { name: /confirm endpoint/i })).toBeDisabled();
  });
});
