import { describe, expect, it, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { AddCredentialModal } from '@/features/targets/components/AddCredentialModal';
import { EditCredentialModal } from '@/features/targets/components/EditCredentialModal';
import type { TargetCredential } from '@/features/targets/components/TargetCredentialsTab';
import {
  BUILTIN_ROLE_PRIVILEGE,
  normalizeRoleName,
  privilegeBadgeText,
  validateRoleName,
} from '@/features/targets/lib/role-privilege';
import { ptkClient } from '@/lib/api/client';

vi.mock('@/lib/api/client', () => ({
  ptkClient: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() },
}));

// ── Shared helper ───────────────────────────────────────────────────────────

describe('role-privilege helpers', () => {
  it('maps built-in roles to the fixed privilege levels', () => {
    expect(BUILTIN_ROLE_PRIVILEGE).toEqual({
      user: 'low',
      admin: 'elevated',
      platformadmin: 'elevated',
      auditor: 'read_only',
    });
  });

  it('normalizes with trim + NFKC + lowercase', () => {
    expect(normalizeRoleName('  ＥＭＰＬＯＹＥＥ ')).toBe('employee');
  });

  it.each(['billing_admin', 'sec-eng_2', 'ab', 'a'.repeat(32)])('accepts %s', (name) => {
    expect(validateRoleName(name)).toBeNull();
  });

  it.each(['', '   ', 'a', 'a'.repeat(33), '1abc', 'a b', 'a:b', 'näme', '<x>'])('rejects %j', (name) => {
    expect(validateRoleName(name)).not.toBeNull();
  });

  it.each(['guest', 'Public', 'unauthenticated', 'none', 'anonymous', 'unauth', 'attacker', 'probe', 'secondary'])(
    'rejects reserved name %s',
    (name) => {
      expect(validateRoleName(name)).toMatch(/reserved/i);
    },
  );

  it('labels legacy and unset levels honestly', () => {
    expect(privilegeBadgeText('low', 'legacy')).toBe('Not set (legacy)');
    expect(privilegeBadgeText(undefined, undefined)).toBe('Not set (legacy)');
    expect(privilegeBadgeText('read_only', 'declared')).toBe('Read-only');
    expect(privilegeBadgeText('elevated', 'builtin')).toBe('Elevated');
  });
});

// ── Add modal ───────────────────────────────────────────────────────────────

describe('AddCredentialModal – custom role privilege level', () => {
  const baseProps = () => ({
    targetId: 'tgt-1',
    targetHost: 'api.example.com',
    onSave: vi.fn().mockResolvedValue(undefined),
    onClose: vi.fn(),
    existingRoles: [] as string[],
    hasBaselineRole: false,
  });

  beforeEach(() => vi.clearAllMocks());

  function chooseCustom() {
    fireEvent.click(screen.getByRole('button', { name: /Role/i }));
    fireEvent.click(screen.getByText('Name your own').closest('li')!);
    return screen.getByLabelText('Custom role name') as HTMLInputElement;
  }

  function fillBearer() {
    fireEvent.change(screen.getByPlaceholderText('eyJhbGciOiJIUzI1NiIsInR5cCI6...'), {
      target: { value: 'opaque_token_12345678' },
    });
  }

  const save = () => screen.getByRole('button', { name: /Save Credential/i });

  it('shows the privilege selector with simple descriptions for a custom role', () => {
    render(<AddCredentialModal {...baseProps()} />);
    chooseCustom();
    const group = screen.getByRole('radiogroup', { name: /Privilege level/i });
    expect(within(group).getByRole('radio', { name: /Low/ })).toBeDefined();
    expect(within(group).getByText('Normal account permissions.')).toBeDefined();
    expect(within(group).getByText('Admin or higher permissions.')).toBeDefined();
    expect(within(group).getByText('Can view but cannot modify.')).toBeDefined();
  });

  it('requires an explicit privilege level (no guessing from the name)', () => {
    render(<AddCredentialModal {...baseProps()} />);
    const input = chooseCustom();
    fillBearer();
    fireEvent.change(input, { target: { value: 'billing_admin' } });
    // name looks "admin" but no level chosen -> cannot save
    expect(save()).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('radio', { name: /Elevated/ }));
    expect(save()).toHaveProperty('disabled', false);
  });

  it.each([
    ['Low', 'low'],
    ['Elevated', 'elevated'],
    ['Read-only', 'read_only'],
  ])('sends privilege_level=%s for a custom role', async (label, value) => {
    const props = baseProps();
    render(<AddCredentialModal {...props} />);
    const input = chooseCustom();
    fillBearer();
    fireEvent.change(input, { target: { value: '  Employee ' } });
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(label) }));
    fireEvent.click(save());
    await waitFor(() => expect(props.onSave).toHaveBeenCalledTimes(1));
    expect(props.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ role_name: 'employee', auth_type: 'bearer', privilege_level: value }),
    );
  });

  it('shows a validation error and blocks save for invalid or reserved names', () => {
    render(<AddCredentialModal {...baseProps()} />);
    const input = chooseCustom();
    fillBearer();
    fireEvent.click(screen.getByRole('radio', { name: /Low/ }));

    fireEvent.change(input, { target: { value: 'bad name' } });
    expect(screen.getByRole('alert').textContent).toMatch(/2–32 characters/);
    expect(save()).toHaveProperty('disabled', true);

    fireEvent.change(input, { target: { value: 'guest' } });
    expect(screen.getByRole('alert').textContent).toMatch(/reserved/i);
    expect(save()).toHaveProperty('disabled', true);

    fireEvent.change(input, { target: { value: 'a:b' } });
    expect(save()).toHaveProperty('disabled', true);

    fireEvent.change(input, { target: { value: 'valid_name' } });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(save()).toHaveProperty('disabled', false);
  });

  it('keeps blocking duplicate custom names (case-insensitive)', () => {
    render(<AddCredentialModal {...baseProps()} existingRoles={['Employee']} />);
    const input = chooseCustom();
    fillBearer();
    fireEvent.click(screen.getByRole('radio', { name: /Low/ }));
    fireEvent.change(input, { target: { value: 'employee' } });
    expect(screen.getByText('Role already exists')).toBeDefined();
    expect(save()).toHaveProperty('disabled', true);
  });

  it.each([
    ['user', 'Low'],
    ['admin', 'Elevated'],
    ['platformadmin', 'Elevated'],
    ['auditor', 'Read-only'],
  ])('built-in %s keeps its fixed level and sends no privilege_level', async (role, label) => {
    const props = baseProps();
    render(<AddCredentialModal {...props} />);
    if (role !== 'user') {
      fireEvent.click(screen.getByRole('button', { name: /Role/i }));
      const option = screen.getAllByRole('option').find((li) => within(li).queryByText(role, { exact: true }));
      fireEvent.click(option!);
    }
    expect(screen.getByText(/fixed for built-in roles/i).textContent).toContain(label);
    fillBearer();
    fireEvent.click(save());
    await waitFor(() => expect(props.onSave).toHaveBeenCalledTimes(1));
    const arg = props.onSave.mock.calls[0][0];
    expect(arg.role_name).toBe(role);
    expect('privilege_level' in arg).toBe(false);
  });

  it.each([
    ['cookie_jar', /Cookie/i, 'sessionid=9f2c1a…; csrftoken=7b3e…', 'session_id=abc12345; auth=xyz'],
    ['basic', /Basic/i, null, null],
  ])('custom role works with %s auth', async (auth, tabName, placeholder, value) => {
    const props = baseProps();
    render(<AddCredentialModal {...props} />);
    const input = chooseCustom();
    fireEvent.change(input, { target: { value: 'ops_team' } });
    fireEvent.click(screen.getByRole('radio', { name: /Elevated/ }));
    fireEvent.click(screen.getByRole('tab', { name: tabName }));
    if (placeholder) {
      fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
    } else {
      fireEvent.change(screen.getByPlaceholderText('Username'), { target: { value: 'u1' } });
      fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'pw12345' } });
    }
    fireEvent.click(save());
    await waitFor(() => expect(props.onSave).toHaveBeenCalledTimes(1));
    expect(props.onSave.mock.calls[0][0]).toMatchObject({
      role_name: 'ops_team',
      auth_type: auth,
      privilege_level: 'elevated',
    });
  });

  it('shows an error and re-enables the form when saving fails (no success state)', async () => {
    const props = baseProps();
    props.onSave = vi.fn().mockRejectedValue(new Error('Role already configured'));
    render(<AddCredentialModal {...props} />);
    const input = chooseCustom();
    fillBearer();
    fireEvent.change(input, { target: { value: 'employee' } });
    fireEvent.click(screen.getByRole('radio', { name: /Low/ }));
    fireEvent.click(save());
    await waitFor(() => expect(screen.getByText('Role already configured')).toBeDefined());
    expect(save()).toHaveProperty('disabled', false);
  });
});

// ── Edit modal ──────────────────────────────────────────────────────────────

function makeCred(overrides: Partial<TargetCredential>): TargetCredential {
  return {
    id: 'cred-1',
    target_id: 'tgt-1',
    org_id: 'org-1',
    role_name: 'employee',
    auth_type: 'bearer',
    is_baseline_role: false,
    is_active: true,
    privilege_level: 'low',
    privilege_source: 'declared',
    last_validated_at: null,
    validation_status: 'untested',
    validation_error: null,
    created_at: null,
    credentials: {},
    ...overrides,
  };
}

describe('EditCredentialModal – privilege level', () => {
  const put = ptkClient.put as unknown as ReturnType<typeof vi.fn>;
  const renderEdit = (cred: TargetCredential) => {
    const onSaved = vi.fn();
    render(<EditCredentialModal targetId="tgt-1" targetHost="api.example.com" credential={cred} onSaved={onSaved} onClose={vi.fn()} />);
    return { onSaved };
  };
  const saveBtn = () => screen.getByRole('button', { name: /Save Changes/i });

  beforeEach(() => {
    vi.clearAllMocks();
    put.mockResolvedValue({ data: {} });
  });

  it('edits the level of an existing custom role', async () => {
    const { onSaved } = renderEdit(makeCred({}));
    expect(screen.getByRole('radio', { name: /Low/ }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('radio', { name: /Read-only/ }));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(put).toHaveBeenCalledWith(
      '/api/v2/targets/tgt-1/credentials/cred-1',
      expect.objectContaining({ role_name: 'employee', privilege_level: 'read_only' }),
    );
  });

  it('shows built-in levels as fixed and never sends privilege_level', async () => {
    const { onSaved } = renderEdit(makeCred({ role_name: 'admin', privilege_level: 'elevated', privilege_source: 'builtin' }));
    expect(screen.getByText(/fixed for built-in roles/i).textContent).toContain('Elevated');
    expect(screen.queryByRole('radio', { name: /Low/ })).toBeNull();
    fireEvent.click(saveBtn());
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect('privilege_level' in put.mock.calls[0][1]).toBe(false);
  });

  it('requires an explicit level when a built-in credential is renamed to a custom role', () => {
    renderEdit(makeCred({ role_name: 'admin', privilege_level: 'elevated', privilege_source: 'builtin' }));
    fireEvent.change(screen.getByDisplayValue('admin'), { target: { value: 'ops_lead' } });
    expect(saveBtn()).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('radio', { name: /Elevated/ }));
    expect(saveBtn()).toHaveProperty('disabled', false);
  });

  it('does not convert a legacy credential unless the level is edited', async () => {
    const { onSaved } = renderEdit(makeCred({ role_name: 'Legacy Role', privilege_level: 'low', privilege_source: 'legacy' }));
    expect(screen.getByText(/still infers privilege from the role name/i)).toBeDefined();
    expect(saveBtn()).toHaveProperty('disabled', false); // stored legacy name is not re-validated
    fireEvent.click(saveBtn());
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const body = put.mock.calls[0][1];
    expect(body.role_name).toBe('Legacy Role');
    expect('privilege_level' in body).toBe(false);
  });

  it('sends the level once a legacy credential is explicitly set', async () => {
    const { onSaved } = renderEdit(makeCred({ role_name: 'legacy_role', privilege_level: 'low', privilege_source: 'legacy' }));
    fireEvent.click(screen.getByRole('radio', { name: /Elevated/ }));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(put.mock.calls[0][1].privilege_level).toBe('elevated');
  });

  it('validates a renamed role and shows server errors', async () => {
    renderEdit(makeCred({}));
    fireEvent.change(screen.getByDisplayValue('employee'), { target: { value: 'guest' } });
    expect(screen.getByRole('alert').textContent).toMatch(/reserved/i);
    expect(saveBtn()).toHaveProperty('disabled', true);

    fireEvent.change(screen.getByDisplayValue('guest'), { target: { value: 'valid_role' } });
    put.mockRejectedValueOnce(new Error('Role already exists'));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(screen.getByText(/Role already exists|Failed/i)).toBeDefined());
  });
});

// ── Credentials list ────────────────────────────────────────────────────────

vi.mock('@/contexts/toast-context', () => ({
  useToast: () => ({ error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() }),
}));

describe('TargetCredentialsTab – privilege display and create payload', () => {
  const get = ptkClient.get as unknown as ReturnType<typeof vi.fn>;
  const post = ptkClient.post as unknown as ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows each credential\'s level and marks legacy credentials as not set', async () => {
    const { TargetCredentialsTab } = await import('@/features/targets/components/TargetCredentialsTab');
    get.mockResolvedValue({
      data: {
        items: [
          makeCred({ id: 'a', role_name: 'user', privilege_level: 'low', privilege_source: 'builtin' }),
          makeCred({ id: 'b', role_name: 'admin', privilege_level: 'elevated', privilege_source: 'builtin' }),
          makeCred({ id: 'c', role_name: 'auditor', privilege_level: 'read_only', privilege_source: 'builtin' }),
          makeCred({ id: 'd', role_name: 'employee', privilege_level: 'low', privilege_source: 'declared' }),
          makeCred({ id: 'e', role_name: 'old_role', privilege_level: 'low', privilege_source: 'legacy' }),
          makeCred({ id: 'f', role_name: 'oldest_role', privilege_level: undefined, privilege_source: undefined }),
        ],
        total: 6,
      },
    });
    render(<TargetCredentialsTab targetId="tgt-1" targetHost="api.example.com" />);
    await waitFor(() => expect(screen.getAllByTestId('credential-privilege').length).toBe(6));
    expect(screen.getAllByTestId('credential-privilege').map((n) => n.textContent)).toEqual([
      'Low',
      'Elevated',
      'Read-only',
      'Low',
      'Not set (legacy)',
      'Not set (legacy)',
    ]);
  });

  it('posts privilege_level from the Add modal for a custom role (and omits it for built-ins)', async () => {
    const { TargetCredentialsTab } = await import('@/features/targets/components/TargetCredentialsTab');
    get.mockResolvedValue({ data: { items: [], total: 0 } });
    post.mockResolvedValue({ data: {} });
    render(<TargetCredentialsTab targetId="tgt-1" targetHost="api.example.com" />);
    const addBtn = await screen.findAllByRole('button', { name: /add/i });
    fireEvent.click(addBtn[0]);

    fireEvent.click(await screen.findByRole('button', { name: /^Role/i }));
    fireEvent.click(screen.getByText('Name your own').closest('li')!);
    fireEvent.change(screen.getByLabelText('Custom role name'), { target: { value: 'ops_team' } });
    fireEvent.click(screen.getByRole('radio', { name: /Read-only/ }));
    fireEvent.change(screen.getByPlaceholderText('eyJhbGciOiJIUzI1NiIsInR5cCI6...'), {
      target: { value: 'opaque_token_12345678' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Credential/i }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith(
      '/api/v2/targets/tgt-1/credentials',
      expect.objectContaining({ role_name: 'ops_team', auth_type: 'bearer', privilege_level: 'read_only' }),
    );
  });
});
