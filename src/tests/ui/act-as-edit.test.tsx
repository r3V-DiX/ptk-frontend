import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('@/lib/api/client', () => ({ ptkClient: { post: vi.fn(), put: vi.fn(), get: vi.fn() } }));
vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));

import { ActAs } from '@/features/ai-pentest/components/new/ActAs';
import type { TargetCredentialItem } from '@/features/ai-pentest/types';

const cred = (over: Partial<TargetCredentialItem>): TargetCredentialItem => ({
  id: 'c1', role_name: 'admin', auth_type: 'basic', is_baseline_role: false, is_active: true,
  privilege_level: 'elevated', privilege_source: 'builtin', validation_status: 'untested', has_otp: true, ...over,
});

function setup(credentials: TargetCredentialItem[]) {
  render(
    <ActAs targetId="t1" targetHost="api.example.com" credentials={credentials} isLoading={false} error={null}
      onReload={vi.fn()} selectedRoles={[]} onToggle={vi.fn()} />,
  );
}

describe('ActAs: Edit login', () => {
  it('shows an Edit button per login that opens the edit modal for that login', () => {
    setup([cred({}), cred({ id: 'c2', role_name: 'partner', privilege_level: 'read_only', has_otp: false })]);
    expect(screen.getAllByRole('button', { name: /Edit login/ })).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Edit login partner' }));
    expect(screen.getByText('Edit Credential')).toBeDefined();
    expect(screen.queryByTestId('otp-set')).toBeNull();
  });

  it('shows "OTP is set" for a login that has an OTP', () => {
    setup([cred({})]);
    fireEvent.click(screen.getByRole('button', { name: 'Edit login admin' }));
    expect(screen.getByTestId('otp-set').textContent).toBe('OTP is set');
  });
});
