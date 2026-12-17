// The question a waiting v2 run asks, and the only two answers it can send.
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TargetCredentialItem } from '@/features/ai-pentest/types';
import type { EndpointOption } from '@/features/ai-pentest/utils/run-input';
import { RunInputPrompt } from '@/features/ai-pentest/components/v2/RunInputPrompt';

// The real dialog is large and has its own tests. This stand-in only drives onSave/onClose.
vi.mock('@/features/targets/components/AddCredentialModal', () => ({
  AddCredentialModal: ({ onSave, onClose }: { onSave: (d: unknown) => Promise<void>; onClose: () => void }) => (
    <div role="dialog" aria-label="Add login">
      <button type="button" onClick={() => void onSave({ role_name: 'ops', auth_type: 'bearer_token', secret: 'S3CRET-VALUE' }).catch(() => undefined)}>Save stub</button>
      <button type="button" onClick={onClose}>Close stub</button>
    </div>
  ),
}));

const cred = (id: string, role: string): TargetCredentialItem => ({ id, role_name: role, auth_type: 'bearer_token', is_baseline_role: false, is_active: true, validation_status: 'valid' }) as TargetCredentialItem;
const EPS: EndpointOption[] = [
  { id: 'dashboard', name: 'Dashboard', method: 'GET', path: '/dashboard', category: 'Web page', tested: true },
  { id: 'orders', name: 'Orders', method: 'GET', path: '/api/orders', category: 'REST API', tested: false },
];

const base = { runId: 'run-1', targetId: 't-1', targetHost: 'app.example.com', endpoints: EPS };

describe('RunInputPrompt: credentials', () => {
  it('sends only {credential_id} for the picked login and keeps no secret in the DOM or URL', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const list = vi.fn().mockResolvedValue([cred('cred_1', 'admin'), cred('cred_2', 'user')]);
    const onSent = vi.fn();
    const { container } = render(<RunInputPrompt {...base} gate="credentials" instanceId="7" send={send} credentialServices={{ list }} onSent={onSent} />);
    await userEvent.click(await screen.findByRole('radio', { name: /admin/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Use this login' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send).toHaveBeenCalledWith('run-1', { credential_id: 'cred_1' });
    expect(Object.keys(send.mock.calls[0][1])).toEqual(['credential_id']);
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(container.querySelector('input[type="password"]')).toBeNull();
    expect(container.querySelectorAll('textarea').length).toBe(0);
    expect(window.location.href).not.toMatch(/cred_1|secret|token/i);
    expect(screen.getByRole('status')).toHaveTextContent('Sent');
  });

  it('has no password field and every input opts out of autofill', async () => {
    const list = vi.fn().mockResolvedValue([cred('cred_1', 'admin')]);
    const { container } = render(<RunInputPrompt {...base} gate="credentials" instanceId="1" send={vi.fn()} credentialServices={{ list }} />);
    await screen.findByRole('radio', { name: /admin/ });
    expect(container.querySelector('input[type="password"]')).toBeNull();
    container.querySelectorAll('input').forEach((i) => expect(i.getAttribute('autocomplete')).toBe('off'));
  });

  it('the send button needs a pick, and a double click sends once', async () => {
    let resolve!: () => void;
    const send = vi.fn().mockReturnValue(new Promise<void>((r) => { resolve = r; }));
    const list = vi.fn().mockResolvedValue([cred('cred_1', 'admin')]);
    render(<RunInputPrompt {...base} gate="credentials" instanceId="1" send={send} credentialServices={{ list }} />);
    const btn = await screen.findByRole('button', { name: 'Use this login' });
    expect(btn).toBeDisabled();
    await userEvent.click(screen.getByRole('radio', { name: /admin/ }));
    await userEvent.dblClick(btn);
    expect(send).toHaveBeenCalledTimes(1);
    resolve();
    await waitFor(() => expect(screen.getByRole('status')).toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Sent' }));
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('a failed send shows a redacted error and unlocks for another try', async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error('upstream said Authorization: Bearer eyJhbGciOi.abc.def failed')).mockResolvedValueOnce(undefined);
    const list = vi.fn().mockResolvedValue([cred('cred_1', 'admin')]);
    render(<RunInputPrompt {...base} gate="credentials" instanceId="1" send={send} credentialServices={{ list }} />);
    await userEvent.click(await screen.findByRole('radio', { name: /admin/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Use this login' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent ?? '').not.toContain('eyJhbGciOi.abc.def');
    await userEvent.click(screen.getByRole('button', { name: 'Use this login' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('a new instanceId is a new question and starts unlocked', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const list = vi.fn().mockResolvedValue([cred('cred_1', 'admin')]);
    const { rerender } = render(<RunInputPrompt {...base} gate="credentials" instanceId="1" send={send} credentialServices={{ list }} />);
    await userEvent.click(await screen.findByRole('radio', { name: /admin/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Use this login' }));
    await screen.findByRole('status');
    rerender(<RunInputPrompt {...base} gate="credentials" instanceId="2" send={send} credentialServices={{ list }} />);
    await userEvent.click(await screen.findByRole('radio', { name: /admin/ }));
    expect(screen.getByRole('button', { name: 'Use this login' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Use this login' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  });

  it('adding a login goes through the injected service, picks it, and never sends the secret to the run', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    let saved = false;
    const list = vi.fn().mockImplementation(async () => (saved ? [cred('cred_1', 'admin'), cred('cred_9', 'ops')] : [cred('cred_1', 'admin')]));
    const add = vi.fn().mockImplementation(async () => { saved = true; return cred('cred_9', 'ops'); });
    render(<RunInputPrompt {...base} gate="credentials" instanceId="1" send={send} credentialServices={{ list, add }} />);
    await screen.findByRole('radio', { name: /admin/ });
    await userEvent.click(screen.getByRole('button', { name: /Add a login/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save stub' }));
    expect(add).toHaveBeenCalledWith('t-1', expect.objectContaining({ role_name: 'ops' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(screen.getByRole('radio', { name: /ops/ })).toBeChecked());
    await userEvent.click(screen.getByRole('button', { name: 'Use this login' }));
    await waitFor(() => expect(send).toHaveBeenCalledWith('run-1', { credential_id: 'cred_9' }));
    expect(JSON.stringify(send.mock.calls)).not.toContain('S3CRET-VALUE');
    expect(document.body.innerHTML).not.toContain('S3CRET-VALUE');
  });

  it('shows a retry when saved logins cannot be loaded', async () => {
    const list = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce([cred('cred_1', 'admin')]);
    render(<RunInputPrompt {...base} gate="credentials" instanceId="1" send={vi.fn()} credentialServices={{ list }} />);
    await userEvent.click(await screen.findByRole('button', { name: /Retry/ }));
    expect(await screen.findByRole('radio', { name: /admin/ })).toBeInTheDocument();
  });
});

describe('RunInputPrompt: endpoint choice', () => {
  it('lists endpoints, disables tested ones, and sends exactly {choice}', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    render(<RunInputPrompt {...base} gate="select" instanceId="3" send={send} />);
    expect(screen.getByRole('radio', { name: /Dashboard/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Test this endpoint' })).toBeDisabled();
    await userEvent.click(screen.getByRole('radio', { name: /Orders/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Test this endpoint' }));
    await waitFor(() => expect(send).toHaveBeenCalledWith('run-1', { choice: 'orders' }));
    expect(Object.keys(send.mock.calls[0][1])).toEqual(['choice']);
  });

  it('offers Finish only once something was tested', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(<RunInputPrompt {...base} gate="select" instanceId="3" send={send} />);
    await userEvent.click(screen.getByRole('button', { name: 'Finish assessment' }));
    await waitFor(() => expect(send).toHaveBeenCalledWith('run-1', { choice: 'finish' }));
    rerender(<RunInputPrompt {...base} endpoints={EPS.map((e) => ({ ...e, tested: false }))} gate="select" instanceId="4" send={send} />);
    expect(screen.queryByRole('button', { name: 'Finish assessment' })).toBeNull();
  });

  it('says so when no endpoint was found, and an unknown gate only explains the pause', () => {
    const { rerender } = render(<RunInputPrompt {...base} endpoints={[]} gate="select" instanceId="1" send={vi.fn()} />);
    expect(screen.getByText('No endpoints were discovered.')).toBeInTheDocument();
    rerender(<RunInputPrompt {...base} gate="unknown" instanceId="1" send={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Input needed' })).toHaveTextContent('paused until it receives an answer');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('RunInputPrompt: step checkpoint', () => {
  const checkpoint = (stepId: string) => ({
    kind: 'step_checkpoint' as const, question: `Approve ${stepId}?`, step_id: stepId, test_id: 'T-CSRF-TOKEN', name: 'CSRF probe',
    risk_reason: 'catalogue', endpoint: null, options: ['approve_step', 'skip_step'],
  });

  it('sends one answer per click-storm, then tells the person it was received', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const onSent = vi.fn().mockResolvedValue(undefined);
    render(<RunInputPrompt {...base} gate="step_checkpoint" instanceId="3" pending={checkpoint('S11')} send={send} onSent={onSent} />);
    const approve = screen.getByRole('button', { name: 'Approve this step' });
    await userEvent.click(approve);
    await userEvent.click(approve);
    await userEvent.click(approve);
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send).toHaveBeenCalledWith('run-1', { choice: 'approve_step' });
    expect(await screen.findByText(/Your answer was received/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve this step' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Skip this step' })).toBeDisabled();
  });

  it('a different step is a new question: unlocked, and answerable with the same choice', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(<RunInputPrompt {...base} gate="step_checkpoint" instanceId="3" pending={checkpoint('S10')} send={send} />);
    await userEvent.click(screen.getByRole('button', { name: 'Approve this step' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    // same waiting node (same instanceId), next risky step
    rerender(<RunInputPrompt {...base} gate="step_checkpoint" instanceId="3" pending={checkpoint('S11')} send={send} />);
    const approve = screen.getByRole('button', { name: 'Approve this step' });
    expect(approve).toBeEnabled();
    await userEvent.click(approve);
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(send).toHaveBeenLastCalledWith('run-1', { choice: 'approve_step' });
  });

  it('unlocks and shows the error when the send fails', async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error('network down')).mockResolvedValue(undefined);
    render(<RunInputPrompt {...base} gate="step_checkpoint" instanceId="3" pending={checkpoint('S11')} send={send} />);
    await userEvent.click(screen.getByRole('button', { name: 'Approve this step' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Approve this step' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  });
});
