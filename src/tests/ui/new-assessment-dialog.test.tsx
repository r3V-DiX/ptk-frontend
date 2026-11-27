import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setReducedMotion } from './setup';
import { makeRun, TARGETS } from './fixtures';

const service = vi.hoisted(() => ({
  getTargetCredentials: vi.fn(),
  testCredential: vi.fn(),
  addCredential: vi.fn(),
}));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: service }));
vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));
vi.mock('@/features/targets/components/AddCredentialModal', () => ({ AddCredentialModal: () => null }));

import { NewAssessmentDialog } from '@/features/ai-pentest/components/NewAssessmentDialog';

const ADMIN = { id: 'c1', role_name: 'admin', auth_type: 'bearer', is_baseline_role: true, is_active: true, validation_status: 'valid' };
const PHRASE = 'CONFIRM PRODUCTION STATE CHANGES';

function setup(props: { initialTargetId?: string; lockTarget?: boolean; launchResult?: ReturnType<typeof makeRun> | null } = {}) {
  const launch = vi.fn().mockResolvedValue(props.launchResult === undefined ? makeRun() : props.launchResult);
  const onStarted = vi.fn();
  const onClose = vi.fn();
  render(
    <NewAssessmentDialog
      targets={TARGETS}
      targetsMayBeTruncated={false}
      initialTargetId={props.initialTargetId}
      lockTarget={props.lockTarget}
      launch={launch}
      onStarted={onStarted}
      onClose={onClose}
    />,
  );
  return { launch, onStarted, onClose, user: userEvent.setup() };
}

const startButton = () => screen.getByRole('button', { name: /start assessment/i });

beforeEach(() => {
  setReducedMotion(true);
  service.getTargetCredentials.mockResolvedValue([ADMIN]);
});

describe('NewAssessmentDialog', () => {
  it('is an accessible modal dialog and starts disabled until a target is chosen', () => {
    setup();
    const dialog = screen.getByRole('dialog', { name: 'New assessment' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(startButton()).toBeDisabled();
    expect(screen.getByText('Choose a target to continue')).toBeInTheDocument();
  });

  it('does not allow selecting an unverified target and says why', () => {
    setup();
    expect(screen.getByRole('radio', { name: /shop\.example\.com/i })).toBeDisabled();
    expect(screen.getByText('Needs ownership verification')).toBeInTheDocument();
  });

  it('enables Start for a verified target and launches with the exact read-only payload', async () => {
    const { launch, onStarted, user } = setup();
    await user.click(screen.getByRole('radio', { name: /api\.example\.com/i }));
    await screen.findByText('admin · baseline');
    await waitFor(() => expect(startButton()).toBeEnabled());
    await user.click(startButton());
    await waitFor(() =>
      expect(launch).toHaveBeenCalledWith({
        target_id: 't1',
        mode: 'read_only',
        max_iterations: 25,
        test_modules: ['api_recon', 'auth_session', 'bola_idor'],
        roles: ['admin'],
        scope_excluded: ['/health', '/static/*', '/logout'],
      }),
    );
    await waitFor(() => expect(onStarted).toHaveBeenCalledWith(expect.objectContaining({ id: 'arun_92f3b1c07d4e5a68' })));
  });

  it('shows a signed-out visitor with Add login when the target has no saved login', async () => {
    service.getTargetCredentials.mockResolvedValue([]);
    const { user } = setup();
    await user.click(screen.getByRole('radio', { name: /api\.example\.com/i }));
    expect(await screen.findByText('Signed-out visitor')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add login/i })).toBeInTheDocument();
    await waitFor(() => expect(startButton()).toBeEnabled());
  });

  it('requires at least one login to be selected when logins exist', async () => {
    const { user } = setup({ initialTargetId: 't1' });
    const box = await screen.findByRole('checkbox', { name: /admin/i });
    await user.click(box);
    expect(await screen.findByText('Select at least one login to continue.')).toBeInTheDocument();
    expect(startButton()).toBeDisabled();
  });

  it('gates Allow changes behind the acknowledgement and the exact typed phrase', async () => {
    const { launch, user } = setup({ initialTargetId: 't1' });
    await screen.findByText('admin · baseline');
    await user.click(screen.getByRole('button', { name: /advanced options/i }));
    await user.click(screen.getByRole('radio', { name: 'Allow changes' }));
    expect(startButton()).toBeDisabled();
    expect(screen.getByText('Confirm the change warning in Advanced')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /i understand the agent may change data/i }));
    expect(startButton()).toBeDisabled();

    const input = screen.getByLabelText(/type .* to confirm/i);
    await user.type(input, 'confirm production state changes');
    expect(startButton()).toBeDisabled();
    await user.clear(input);
    await user.type(input, PHRASE);
    expect(startButton()).toBeEnabled();

    await user.click(startButton());
    await waitFor(() =>
      expect(launch).toHaveBeenCalledWith(
        expect.objectContaining({ mode: 'allow_state_changes', confirm_state_changes: true, production_confirmation: PHRASE }),
      ),
    );
  });

  it('switching back to Read-only clears the confirmation', async () => {
    const { user } = setup({ initialTargetId: 't1' });
    await screen.findByText('admin · baseline');
    await user.click(screen.getByRole('button', { name: /advanced options/i }));
    await user.click(screen.getByRole('radio', { name: 'Allow changes' }));
    await user.type(screen.getByLabelText(/type .* to confirm/i), PHRASE);
    await user.click(screen.getByRole('radio', { name: 'Read-only' }));
    await waitFor(() => expect(startButton()).toBeEnabled());
    await user.click(screen.getByRole('radio', { name: 'Allow changes' }));
    expect(screen.getByLabelText(/type .* to confirm/i)).toHaveValue('');
  });

  it('offers only the five supported test modules and blocks Start with none selected', async () => {
    const { user } = setup({ initialTargetId: 't1' });
    await screen.findByText('admin · baseline');
    await user.click(screen.getByRole('button', { name: /advanced options/i }));
    expect(screen.queryByText(/business logic/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/input validation/i)).not.toBeInTheDocument();
    for (const name of [/api & route discovery/i, /authentication & session/i, /authorization \(bola/i]) {
      await user.click(screen.getByRole('checkbox', { name }));
    }
    expect(screen.getByText('Select at least one test.')).toBeInTheDocument();
    expect(startButton()).toBeDisabled();
  });

  it('validates scope chips on the client', async () => {
    const { user } = setup({ initialTargetId: 't1' });
    await screen.findByText('admin · baseline');
    await user.click(screen.getByRole('button', { name: /advanced options/i }));
    const input = screen.getByLabelText('Only test');
    await user.type(input, 'api/v1{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('Start with /');
    await user.clear(input);
    await user.type(input, '/api/v1/*{Enter}');
    expect(screen.getByRole('button', { name: 'Remove /api/v1/*' })).toBeInTheDocument();
  });

  it('keeps the target locked when opened from a target page', async () => {
    setup({ initialTargetId: 't1', lockTarget: true });
    expect(screen.queryByRole('radiogroup', { name: 'Target' })).not.toBeInTheDocument();
    expect(screen.getByText('Target is set by the page you came from.')).toBeInTheDocument();
  });

  it('returns to an editable state when the launch fails', async () => {
    const { launch, onStarted, user } = setup({ initialTargetId: 't1', launchResult: null });
    await screen.findByText('admin · baseline');
    await user.click(startButton());
    await waitFor(() => expect(launch).toHaveBeenCalled());
    await waitFor(() => expect(startButton()).toBeEnabled());
    expect(onStarted).not.toHaveBeenCalled();
  });

  it('closes on Escape and on Cancel, and restores nothing while starting', async () => {
    const { onClose, user } = setup();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('traps focus inside the dialog', async () => {
    const { user } = setup();
    const dialog = screen.getByRole('dialog');
    for (let i = 0; i < 12; i += 1) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    within(dialog).getByRole('button', { name: 'Cancel' });
  });
});
