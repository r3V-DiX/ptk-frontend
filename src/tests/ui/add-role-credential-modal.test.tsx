import { describe, expect, it, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AddCredentialModal } from '@/features/targets/components/AddCredentialModal';
import { ptkClient } from '@/lib/api/client';

vi.mock('@/lib/api/client', () => ({
  ptkClient: {
    post: vi.fn(),
  },
}));

describe('AddCredentialModal UI & Interactions', () => {
  const defaultProps = {
    targetId: 'tgt-123',
    targetHost: 'api.example.com',
    onSave: vi.fn(),
    onClose: vi.fn(),
    existingRoles: ['existing_admin'],
    hasBaselineRole: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders modal with target host, role dropdown, auth tabs and default probe path', () => {
    render(<AddCredentialModal {...defaultProps} />);

    expect(screen.getByText('Add Role Credential')).toBeDefined();
    expect(screen.getByText('api.example.com')).toBeDefined();
    expect(screen.getByRole('button', { name: /Role/i })).toBeDefined();
    expect(screen.getByRole('tab', { name: /Bearer/i })).toBeDefined();
    expect(screen.getByRole('tab', { name: /Cookie/i })).toBeDefined();
    expect(screen.getByRole('tab', { name: /Headers/i })).toBeDefined();
    expect(screen.getByRole('tab', { name: /Basic/i })).toBeDefined();
    expect(screen.getByLabelText('Verification endpoint')).toBeDefined();
  });

  it('leaves the verification endpoint empty for every auth type', () => {
    render(<AddCredentialModal {...defaultProps} />);
    const endpoint = () => screen.getByLabelText('Verification endpoint') as HTMLInputElement;

    for (const tab of [/Bearer/i, /Cookie/i, /Headers/i, /Basic/i]) {
      fireEvent.click(screen.getByRole('tab', { name: tab }));
      expect(endpoint().value).toBe('');
    }
  });

  it('allows selecting a built-in role and custom role from dropdown', async () => {
    render(<AddCredentialModal {...defaultProps} />);

    const roleButton = screen.getByRole('button', { name: /Role/i });
    fireEvent.click(roleButton);

    // Click 'admin' option
    const adminOpt = screen.getAllByText('Elevated privileges')[0].closest('li')!;
    fireEvent.click(adminOpt);

    expect(screen.getAllByText('Elevated privileges').length).toBeGreaterThanOrEqual(1);

    // Re-open and select Custom role
    fireEvent.click(roleButton);
    const customOpt = screen.getByText('Name your own').closest('li')!;
    fireEvent.click(customOpt);

    const customInput = screen.getByPlaceholderText(/Enter custom role name/i);
    expect(customInput).toBeDefined();

    fireEvent.change(customInput, { target: { value: 'sec_engineer' } });
    expect(customInput).toHaveProperty('value', 'sec_engineer');
  });

  it('guards against duplicate role names and blocks saving', async () => {
    render(<AddCredentialModal {...defaultProps} existingRoles={['admin', 'user']} />);

    const saveBtn = screen.getByRole('button', { name: /Save Credential/i });
    expect(saveBtn).toHaveProperty('disabled', true);

    // 'user' is already in existingRoles
    expect(screen.getByText('Role already exists')).toBeDefined();
  });

  it('handles Bearer token input, strips "Bearer " prefix and decodes JWT expiry', () => {
    render(<AddCredentialModal {...defaultProps} existingRoles={[]} />);

    const tokenArea = screen.getByPlaceholderText('eyJhbGciOiJIUzI1NiIsInR5cCI6...');

    // Paste a token with "Bearer " prefix
    // A synthetic JWT payload with future exp: {"exp": 4102444800, "sub": "test"}
    const futureExpB64 = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 7200, sub: 'test' }));
    const syntheticJwt = `Bearer eyJhbGciOiJIUzI1NiJ9.${futureExpB64}.syntheticSignature123`;

    fireEvent.change(tokenArea, { target: { value: syntheticJwt } });

    expect(screen.getByText('Valid JWT')).toBeDefined();
    expect(screen.getByText(/Expires in/i)).toBeDefined();

    // Save button should now be enabled
    const saveBtn = screen.getByRole('button', { name: /Save Credential/i });
    expect(saveBtn).toHaveProperty('disabled', false);
  });

  it('detects expired JWT and disables Save button', () => {
    render(<AddCredentialModal {...defaultProps} existingRoles={[]} />);

    const tokenArea = screen.getByPlaceholderText('eyJhbGciOiJIUzI1NiIsInR5cCI6...');
    const pastExpB64 = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 7200, sub: 'test' }));
    const expiredJwt = `eyJhbGciOiJIUzI1NiJ9.${pastExpB64}.syntheticSignature123`;

    fireEvent.change(tokenArea, { target: { value: expiredJwt } });

    expect(screen.getByText('Expired')).toBeDefined();
    const saveBtn = screen.getByRole('button', { name: /Save Credential/i });
    expect(saveBtn).toHaveProperty('disabled', true);
  });

  it('switches to Cookie Jar and builds cookie payload', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<AddCredentialModal {...defaultProps} onSave={onSave} existingRoles={[]} />);

    const cookieTab = screen.getByRole('tab', { name: /Cookie/i });
    fireEvent.click(cookieTab);

    const cookieArea = screen.getByPlaceholderText('sessionid=9f2c1a…; csrftoken=7b3e…');
    fireEvent.change(cookieArea, { target: { value: 'session_id=abc12345; auth=xyz' } });

    const saveBtn = screen.getByRole('button', { name: /Save Credential/i });
    expect(saveBtn).toHaveProperty('disabled', false);

    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        role_name: 'user',
        auth_type: 'cookie_jar',
        payload: {
          cookies: {
            session_id: 'abc12345',
            auth: 'xyz',
          },
        },
        probe_path: undefined,
        is_baseline_role: false,
      });
    });
  });

  it('switches to Custom Headers, adds dynamic rows and saves correct headers payload', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<AddCredentialModal {...defaultProps} onSave={onSave} existingRoles={[]} />);

    const headersTab = screen.getByRole('tab', { name: /Headers/i });
    fireEvent.click(headersTab);

    // Initial row has X-API-Key
    const valInput1 = screen.getByLabelText('Header value 1');
    fireEvent.change(valInput1, { target: { value: 'test-api-key-123' } });

    // Add another row
    const addBtn = screen.getByRole('button', { name: /\+ Add header/i });
    fireEvent.click(addBtn);

    const nameInput2 = screen.getByLabelText('Header name 2');
    const valInput2 = screen.getByLabelText('Header value 2');
    fireEvent.change(nameInput2, { target: { value: 'X-Tenant-Id' } });
    fireEvent.change(valInput2, { target: { value: 'tenant-99' } });

    const saveBtn = screen.getByRole('button', { name: /Save Credential/i });
    expect(saveBtn).toHaveProperty('disabled', false);

    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        role_name: 'user',
        auth_type: 'custom_headers',
        payload: {
          headers: {
            'X-API-Key': 'test-api-key-123',
            'X-Tenant-Id': 'tenant-99',
          },
        },
        probe_path: undefined,
        is_baseline_role: false,
      });
    });
  });

  it('switches to Basic auth and handles username and password inputs', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<AddCredentialModal {...defaultProps} onSave={onSave} existingRoles={[]} />);

    const basicTab = screen.getByRole('tab', { name: /Basic/i });
    fireEvent.click(basicTab);

    const userInput = screen.getByPlaceholderText('Username');
    const passInput = screen.getByPlaceholderText('Password');

    fireEvent.change(userInput, { target: { value: 'admin_user' } });
    fireEvent.change(passInput, { target: { value: 'SecretPassword!1' } });

    const saveBtn = screen.getByRole('button', { name: /Save Credential/i });
    expect(saveBtn).toHaveProperty('disabled', false);

    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        role_name: 'user',
        auth_type: 'basic',
        payload: {
          username: 'admin_user',
          password: 'SecretPassword!1',
        },
        probe_path: undefined,
        is_baseline_role: false,
      });
    });
  });

  describe('Basic static OTP', () => {
    const fillBasic = () => {
      fireEvent.click(screen.getByRole('tab', { name: /Basic/i }));
      fireEvent.change(screen.getByPlaceholderText('Username'), { target: { value: 'admin_user' } });
      fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'SecretPassword!1' } });
    };
    const otpInput = () => screen.getByLabelText('Static OTP') as HTMLInputElement;
    const saveBtn = () => screen.getByRole('button', { name: /Save Credential/i });

    it('shows the optional OTP field with its helper text', () => {
      render(<AddCredentialModal {...defaultProps} existingRoles={[]} />);
      fillBasic();
      expect(otpInput().type).toBe('password');
      expect(otpInput().getAttribute('inputmode')).toBe('numeric');
      expect(otpInput().getAttribute('autocomplete')).toBe('off');
      expect(screen.getByText(/A fixed OTP the site accepts for testing/i)).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: 'Show OTP' }));
      expect(otpInput().type).toBe('text');
    });

    it('keeps the payload exactly {username, password} when OTP is empty', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined);
      render(<AddCredentialModal {...defaultProps} onSave={onSave} existingRoles={[]} />);
      fillBasic();
      fireEvent.click(saveBtn());
      await waitFor(() => expect(onSave).toHaveBeenCalled());
      expect(onSave.mock.calls[0][0].payload).toStrictEqual({ username: 'admin_user', password: 'SecretPassword!1' });
    });

    it('adds otp to the payload only when filled', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined);
      render(<AddCredentialModal {...defaultProps} onSave={onSave} existingRoles={[]} />);
      fillBasic();
      fireEvent.change(otpInput(), { target: { value: '123456' } });
      fireEvent.click(saveBtn());
      await waitFor(() => expect(onSave).toHaveBeenCalled());
      expect(onSave.mock.calls[0][0].payload).toStrictEqual({ username: 'admin_user', password: 'SecretPassword!1', otp: '123456' });
    });

    it('accepts digits only and at most 10 characters', () => {
      render(<AddCredentialModal {...defaultProps} existingRoles={[]} />);
      fillBasic();
      fireEvent.change(otpInput(), { target: { value: '12ab34-56 78 90 11' } });
      expect(otpInput().value).toBe('1234567890');
    });

    it.each(['1', '123'])('shows an error and disables Save for a %s-digit OTP', (value) => {
      render(<AddCredentialModal {...defaultProps} existingRoles={[]} />);
      fillBasic();
      expect(saveBtn()).toHaveProperty('disabled', false);
      fireEvent.change(otpInput(), { target: { value } });
      expect(screen.getByRole('alert').textContent).toMatch(/4 to 10 digits/);
      expect(saveBtn()).toHaveProperty('disabled', true);
      fireEvent.change(otpInput(), { target: { value: '1234' } });
      expect(saveBtn()).toHaveProperty('disabled', false);
    });

    it('sends otp to probe-discover only when filled', async () => {
      vi.mocked(ptkClient.post).mockResolvedValue({ data: { data: { discovered_path: '/api/me' } } });
      render(<AddCredentialModal {...defaultProps} existingRoles={[]} />);
      fillBasic();
      fireEvent.click(screen.getByRole('button', { name: /Auto-discover/i }));
      await waitFor(() => expect(ptkClient.post).toHaveBeenCalledTimes(1));
      expect(vi.mocked(ptkClient.post).mock.calls[0][1]).toStrictEqual({ auth_type: 'basic', payload: { username: 'admin_user', password: 'SecretPassword!1' } });
      fireEvent.change(otpInput(), { target: { value: '654321' } });
      fireEvent.click(screen.getByRole('button', { name: /Auto-discover/i }));
      await waitFor(() => expect(ptkClient.post).toHaveBeenCalledTimes(2));
      expect(vi.mocked(ptkClient.post).mock.calls[1][1]).toStrictEqual({ auth_type: 'basic', payload: { username: 'admin_user', password: 'SecretPassword!1', otp: '654321' } });
    });
  });

  it('toggles extraction guide open and closed', () => {
    render(<AddCredentialModal {...defaultProps} />);

    const guideToggle = screen.getByText('Where do I find the token?');
    fireEvent.click(guideToggle);

    expect(screen.getByText(/Open DevTools \(F12\)/i)).toBeDefined();
    expect(screen.getAllByText('Hide steps').length).toBeGreaterThanOrEqual(1);

    // Click "Hide steps" inside the guide
    const hideBtn = screen.getAllByText('Hide steps')[0];
    fireEvent.click(hideBtn);
  });

  it('opens suggested verification paths dropdown and selects an endpoint', () => {
    render(<AddCredentialModal {...defaultProps} />);

    const endpointInput = screen.getByLabelText('Verification endpoint');
    expect(endpointInput).toHaveProperty('value', '');

    const toggleBtn = screen.getByRole('button', { name: /Show suggested paths/i });
    fireEvent.click(toggleBtn);

    const profileOption = screen.getByText('/api/v1/profile').closest('li')!;
    expect(profileOption).toBeDefined();

    fireEvent.click(profileOption);
    expect(endpointInput).toHaveProperty('value', '/api/v1/profile');
  });

  it('runs Auto-discover endpoint probe and shows Verified feedback', async () => {
    (ptkClient.post as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        discovered_path: '/api/v1/profile',
        method: 'GET',
        confidence: 'high',
      },
    });

    render(<AddCredentialModal {...defaultProps} existingRoles={[]} />);

    const discBtn = screen.getByRole('button', { name: /Auto-discover/i });
    fireEvent.click(discBtn);

    await waitFor(() => {
      expect(ptkClient.post).toHaveBeenCalledWith(
        '/api/v2/targets/tgt-123/credentials/probe-discover',
        expect.any(Object)
      );
      expect(screen.getByText('Verified')).toBeDefined();
      expect(screen.getByText(/high confidence/i)).toBeDefined();
    });
  });

  it('warns when setting as reference role if a baseline already exists', () => {
    render(<AddCredentialModal {...defaultProps} hasBaselineRole={true} />);

    const toggle = screen.getByRole('checkbox');
    expect(toggle).toHaveProperty('checked', false);

    fireEvent.click(toggle);
    expect(toggle).toHaveProperty('checked', true);

    expect(
      screen.getByText(/Another role is already configured as the baseline/i)
    ).toBeDefined();
  });

  it('closes on Escape key when dropdowns are closed', () => {
    const onClose = vi.fn();
    render(<AddCredentialModal {...defaultProps} onClose={onClose} />);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
