// The questions a waiting v2 run asks from pending_input: hosts to approve, and the login decision.
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PendingInput, TargetCredentialItem } from '@/features/ai-pentest/types';
import { RunInputPrompt } from '@/features/ai-pentest/components/v2/RunInputPrompt';

const cred = (id: string, role: string): TargetCredentialItem => ({ id, role_name: role, auth_type: 'bearer_token', is_baseline_role: false, is_active: true, validation_status: 'valid' }) as TargetCredentialItem;
const base = { runId: 'run-1', targetId: 't-1', targetHost: 'app.example.com', endpoints: [] };

const HOSTS: PendingInput = {
  kind: 'host_approval',
  hosts: [{ id: 'h1', host: 'app.example.com' }, { id: 'h2', host: null }],
  total: 2,
  options: ['approve:<id>', 'reject:<id>', 'approve_all', 'reject_all', 'done'],
};

describe('host approval', () => {
  it('sends ONE choice per click, only for the answers the run offers, then re-reads the run', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue(undefined);
    const onSent = vi.fn().mockResolvedValue(undefined);
    render(<RunInputPrompt {...base} gate="host_approval" pending={HOSTS} instanceId="3" send={send} onSent={onSent} />);
    expect(screen.getByText('app.example.com')).toBeInTheDocument();
    expect(screen.getByText('h2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Approve app.example.com' }));
    await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('run-1', { choice: 'approve:h1' });
    expect(Object.keys(send.mock.calls[0][1])).toEqual(['choice']);
    expect(send.mock.invocationCallOrder[0]).toBeLessThan(onSent.mock.invocationCallOrder[0]);
  });

  it('stays usable when the run asks again (another click sends another answer) and shows nothing once the question is gone', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(<RunInputPrompt {...base} gate="host_approval" pending={HOSTS} instanceId="3" send={send} onSent={vi.fn().mockResolvedValue(undefined)} />);
    await user.click(screen.getByRole('button', { name: 'Approve all' }));
    const left: PendingInput = { kind: 'host_approval', hosts: [{ id: 'h2', host: null }], total: 1, options: ['approve:<id>', 'done'] };
    rerender(<RunInputPrompt {...base} gate="host_approval" pending={left} instanceId="4" send={send} onSent={vi.fn().mockResolvedValue(undefined)} />);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(send.mock.calls.map((c) => c[1])).toEqual([{ choice: 'approve_all' }, { choice: 'done' }]);
    rerender(<RunInputPrompt {...base} gate="unknown" pending={null} instanceId="run" send={send} />);
    expect(screen.queryByRole('button', { name: 'Done' })).not.toBeInTheDocument();
  });

  it('offers only the answers the run lists, and says when only some hosts are shown', () => {
    const some: PendingInput = { kind: 'host_approval', hosts: [{ id: 'h1', host: 'app.example.com' }], total: 30, options: ['approve:<id>', 'done'] };
    render(<RunInputPrompt {...base} gate="host_approval" pending={some} instanceId="3" send={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Approve app.example.com' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject app.example.com' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve all' })).not.toBeInTheDocument();
    expect(screen.getByText(/Showing 1 of 30 hosts/)).toBeInTheDocument();
  });

  it('shows a masked error, sends nothing more, and does not re-read when the answer is refused', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockRejectedValue(new Error('Bearer abcdef1234567890abcdef1234567890 refused'));
    const onSent = vi.fn();
    render(<RunInputPrompt {...base} gate="host_approval" pending={HOSTS} instanceId="3" send={send} onSent={onSent} />);
    await user.click(screen.getByRole('button', { name: 'Reject all' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('alert').textContent).not.toContain('abcdef1234567890abcdef1234567890');
    expect(onSent).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Reject all' })).toBeEnabled();
  });
});

describe('login decision', () => {
  const LOGIN: Extract<PendingInput, { kind: 'login_check_exhausted' }> = { kind: 'login_check_exhausted', outcome: 'UNREACHABLE', options: ['retry', 'continue_public'] };
  const list = vi.fn().mockResolvedValue([cred('cred_1', 'admin')]);

  it('retry and continue_public each send one choice, then lock the other answers', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue(undefined);
    render(<RunInputPrompt {...base} gate="login_decision" pending={LOGIN} instanceId="5" send={send} credentialServices={{ list }} />);
    expect(screen.getByText(/could not be reached/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue without login' }));
    expect(send).toHaveBeenCalledWith('run-1', { choice: 'continue_public' });
    expect(screen.getByRole('button', { name: 'Retry login check' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Retry login check' }));
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('a rejected login offers no retry, only another saved login or continuing without one', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue(undefined);
    const rejected: PendingInput = { kind: 'login_rejected', outcome: 'OTP_REJECTED', options: ['credential_id', 'continue_public'] };
    render(<RunInputPrompt {...base} gate="login_decision" pending={rejected} instanceId="5" send={send} credentialServices={{ list }} />);
    expect(screen.getByText(/one-time code/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry login check' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue without login' }));
    expect(send).toHaveBeenCalledWith('run-1', { choice: 'continue_public' });
  });

  it('a saved login sends only {credential_id}, and a second answer on the same question is refused', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue(undefined);
    render(<RunInputPrompt {...base} gate="login_decision" pending={{ ...LOGIN, outcome: 'TIMEOUT' }} instanceId="5" send={send} credentialServices={{ list }} />);
    expect(screen.getByText(/timed out/)).toBeInTheDocument();
    await user.click(await screen.findByRole('radio', { name: /admin/ }));
    await user.click(screen.getByRole('button', { name: 'Use this login' }));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('run-1', { credential_id: 'cred_1' });
    expect(Object.keys(send.mock.calls[0][1])).toEqual(['credential_id']);
    expect(screen.getByRole('button', { name: 'Retry login check' })).toBeDisabled();
  });
});

describe('no readable question', () => {
  it('keeps the safe waiting text, with no buttons, even when a host gate has no pending_input', () => {
    render(<RunInputPrompt {...base} gate="unknown" pending={null} instanceId="run" send={vi.fn()} />);
    expect(screen.getByText(/paused until it receives an answer/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    render(<RunInputPrompt {...base} gate="host_approval" pending={null} instanceId="run" send={vi.fn()} />);
    expect(screen.getAllByRole('region', { name: 'Input needed' })).toHaveLength(2);
  });
});
