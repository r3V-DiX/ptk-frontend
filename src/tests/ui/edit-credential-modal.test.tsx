import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EditCredentialModal } from '@/features/targets/components/EditCredentialModal';
import type { TargetCredential } from '@/features/targets/components/TargetCredentialsTab';
import { ptkClient } from '@/lib/api/client';

vi.mock('@/lib/api/client', () => ({ ptkClient: { post: vi.fn(), put: vi.fn() } }));

function makeCredential(over: Partial<TargetCredential> = {}): TargetCredential {
  return {
    id: 'tcred_1', target_id: 'tgt-1', org_id: 'org-1', role_name: 'user', auth_type: 'basic',
    is_baseline_role: false, is_active: true, privilege_level: 'low', privilege_source: 'builtin',
    last_validated_at: null, validation_status: 'untested', validation_error: null, created_at: null,
    credentials: { username: '***', password: '***' },
    ...over,
  };
}

function setup(over: Partial<TargetCredential> = {}) {
  const onSaved = vi.fn();
  render(<EditCredentialModal targetId="tgt-1" targetHost="api.example.com" credential={makeCredential(over)} onSaved={onSaved} onClose={vi.fn()} />);
  return { onSaved };
}

const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const save = () => screen.getByRole('button', { name: /Save Changes/i });
const sentBody = (): Record<string, unknown> => vi.mocked(ptkClient.put).mock.calls[0][1] as Record<string, unknown>;

async function saveAndWait() {
  fireEvent.click(save());
  await waitFor(() => expect(ptkClient.put).toHaveBeenCalledTimes(1));
}

describe('EditCredentialModal: Basic branch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ptkClient.put).mockResolvedValue({ data: {} });
  });

  it('shows Username, Password and Static OTP fields and no generic secret textarea', () => {
    setup();
    expect(field('Username').value).toBe('');
    expect(field('Password').type).toBe('password');
    expect(field('Static OTP').type).toBe('password');
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('shows "OTP is set" only when has_otp is true, and never a value', () => {
    setup({ has_otp: true });
    expect(screen.getByTestId('otp-set').textContent).toBe('OTP is set');
    expect(field('Static OTP').value).toBe('');
    expect(screen.getByRole('button', { name: 'Remove OTP' })).toBeDefined();
  });

  it('does not show OTP state or Remove OTP when no OTP is stored', () => {
    setup({ has_otp: false });
    expect(screen.queryByTestId('otp-set')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove OTP' })).toBeNull();
  });

  it('sends no payload at all when nothing was changed (keeps everything, OTP included)', async () => {
    setup({ has_otp: true });
    await saveAndWait();
    expect(sentBody()).not.toHaveProperty('payload');
  });

  it('never sends an empty payload for whitespace-only input', async () => {
    setup();
    fireEvent.change(field('Username'), { target: { value: '   ' } });
    await saveAndWait();
    expect(sentBody()).not.toHaveProperty('payload');
  });

  it('sends only the changed password and keeps the OTP', async () => {
    setup({ has_otp: true });
    fireEvent.change(field('Password'), { target: { value: 'NewPass!2' } });
    await saveAndWait();
    expect(sentBody().payload).toStrictEqual({ password: 'NewPass!2' });
  });

  it('sends only the username when only the username changed', async () => {
    setup();
    fireEvent.change(field('Username'), { target: { value: ' bob ' } });
    await saveAndWait();
    expect(sentBody().payload).toStrictEqual({ username: 'bob' });
  });

  it('changes the OTP with digits only', async () => {
    setup({ has_otp: true });
    fireEvent.change(field('Static OTP'), { target: { value: '99ab88 77' } });
    expect(field('Static OTP').value).toBe('998877');
    await saveAndWait();
    expect(sentBody().payload).toStrictEqual({ otp: '998877' });
  });

  it('adds an OTP to a credential that had none', async () => {
    setup({ has_otp: false });
    fireEvent.change(field('Static OTP'), { target: { value: '123456' } });
    await saveAndWait();
    expect(sentBody().payload).toStrictEqual({ otp: '123456' });
  });

  it('Remove OTP sends otp: "" and nothing else', async () => {
    setup({ has_otp: true });
    fireEvent.click(screen.getByRole('button', { name: 'Remove OTP' }));
    expect(screen.getByTestId('otp-removing')).toBeDefined();
    expect(field('Static OTP').disabled).toBe(true);
    await saveAndWait();
    expect(sentBody().payload).toStrictEqual({ otp: '' });
  });

  it('Undo cancels the removal', async () => {
    setup({ has_otp: true });
    fireEvent.click(screen.getByRole('button', { name: 'Remove OTP' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await saveAndWait();
    expect(sentBody()).not.toHaveProperty('payload');
  });

  it('shows an error and disables Save for an OTP that is not 4 to 10 digits', () => {
    setup();
    fireEvent.change(field('Static OTP'), { target: { value: '123' } });
    expect(screen.getByRole('alert').textContent).toMatch(/4 to 10 digits/);
    expect(save()).toHaveProperty('disabled', true);
    fireEvent.change(field('Static OTP'), { target: { value: '1234' } });
    expect(save()).toHaveProperty('disabled', false);
  });

  it('auto-discover needs a new username and password and sends otp only when filled', async () => {
    vi.mocked(ptkClient.post).mockResolvedValue({ data: { data: { discovered_path: '/api/me' } } });
    setup();
    const discover = () => screen.getByRole('button', { name: /Auto-discover/i });
    expect(discover()).toHaveProperty('disabled', true);
    fireEvent.change(field('Username'), { target: { value: 'bob' } });
    fireEvent.change(field('Password'), { target: { value: 'pw' } });
    expect(discover()).toHaveProperty('disabled', false);
    fireEvent.click(discover());
    await waitFor(() => expect(ptkClient.post).toHaveBeenCalledTimes(1));
    expect(vi.mocked(ptkClient.post).mock.calls[0][1]).toStrictEqual({ auth_type: 'basic', payload: { username: 'bob', password: 'pw' } });
  });
});

describe('EditCredentialModal: verification endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ptkClient.put).mockResolvedValue({ data: {} });
  });

  it.each(['bearer', 'cookie_jar', 'custom_headers', 'basic'] as const)(
    'is empty by default for %s when no path is saved', async (auth_type) => {
      setup({ auth_type, credentials: {} });
      expect(field('Verification endpoint').value).toBe('');
      await saveAndWait();
      expect(sentBody().probe_path).toBe('');
    });

  it('keeps a saved path and sends "" when the user clears it', async () => {
    setup({ credentials: { probe_path: '/api/me' } });
    expect(field('Verification endpoint').value).toBe('/api/me');
    fireEvent.change(field('Verification endpoint'), { target: { value: '' } });
    await saveAndWait();
    expect(sentBody().probe_path).toBe('');
  });
});

describe('EditCredentialModal: other auth types are unchanged', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ptkClient.put).mockResolvedValue({ data: {} });
  });

  it('bearer still rotates through the secret textarea', async () => {
    setup({ auth_type: 'bearer', credentials: { token: 'abcd...***...wxyz' } });
    fireEvent.change(screen.getByPlaceholderText(/Paste new token/i), { target: { value: 'Bearer newtoken123456' } });
    await saveAndWait();
    expect(sentBody().payload).toMatchObject({ token: 'newtoken123456' });
  });
});
