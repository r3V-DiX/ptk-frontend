import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PublicDiscoveryPanel } from '@/features/ai-pentest/components/v2/panels/PublicDiscoveryPanel';
import { BusinessContextPanel } from '@/features/ai-pentest/components/v2/panels/BusinessContextPanel';
import { MasterTestPlanPanel } from '@/features/ai-pentest/components/v2/panels/MasterTestPlanPanel';
import { EndpointDependencyMap } from '@/features/ai-pentest/components/v2/panels/EndpointDependencyMap';
import { HostApprovalPrompt } from '@/features/ai-pentest/components/v2/prompts/HostApprovalPrompt';
import { SafeProofPrompt } from '@/features/ai-pentest/components/v2/prompts/SafeProofPrompt';
import { MOCK_BUSINESS_CONTEXT, MOCK_ENDPOINT_DEPENDENCY, MOCK_HOST_APPROVALS, MOCK_MASTER_TEST_PLAN, MOCK_PUBLIC_DISCOVERY, MOCK_SAFE_PROOF_REQUEST } from '@/features/ai-pentest/mock/v2-part-d-mock';

describe('PublicDiscoveryPanel', () => {
  it('renders subdomains, probed count, directories, and marks unapproved hosts as Found, not scanned', () => {
    render(<PublicDiscoveryPanel data={MOCK_PUBLIC_DISCOVERY} />);
    expect(screen.getByText('Public discovery results')).toBeInTheDocument();
    expect(screen.getByText('app.example.test')).toBeInTheDocument();
    expect(screen.getByText('api.example.test')).toBeInTheDocument();
    expect(screen.getByText('Found, not scanned')).toBeInTheDocument();
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByText('Blocked')).toBeInTheDocument();
    expect(screen.getByText('Outside firewall allowlist')).toBeInTheDocument();
    expect(screen.getByText('/api/v1/health')).toBeInTheDocument();
    expect(screen.getByText('/swagger.json')).toBeInTheDocument();
  });
});

describe('HostApprovalPrompt', () => {
  it('approves allowlisted host ids and disables blocked hosts with their firewall reason', async () => {
    const onApprove = vi.fn().mockResolvedValue(undefined);
    render(<HostApprovalPrompt hosts={MOCK_HOST_APPROVALS} onApprove={onApprove} />);

    const blockedCheckbox = screen.getByRole('checkbox', { name: /internal-admin\.example\.test/ });
    expect(blockedCheckbox).toBeDisabled();
    expect(screen.getByText('Outside firewall allowlist')).toBeInTheDocument();

    const apiCheckbox = screen.getByRole('checkbox', { name: /api\.example\.test/ });
    await userEvent.click(apiCheckbox);
    await userEvent.click(screen.getByRole('button', { name: 'Approve 2 hosts' }));
    expect(onApprove).toHaveBeenCalledWith({ approved_host_ids: ['h1', 'h2'] });
  });
});

describe('BusinessContextPanel', () => {
  it('renders inferred purpose and workflows as strictly read-only', () => {
    const { container } = render(<BusinessContextPanel context={MOCK_BUSINESS_CONTEXT} />);
    expect(screen.getByText('Business context')).toBeInTheDocument();
    expect(screen.getByText(/Multi-tenant B2B order management portal/)).toBeInTheDocument();
    expect(screen.getByText('Order checkout & refund')).toBeInTheDocument();
    expect(container.querySelectorAll('input, textarea, select, button')).toHaveLength(0);
  });
});

describe('MasterTestPlanPanel', () => {
  it('shows planned vs done checks per endpoint and role and filters cleanly', async () => {
    render(<MasterTestPlanPanel items={MOCK_MASTER_TEST_PLAN} />);
    expect(screen.getByText('Master test plan')).toBeInTheDocument();
    expect(screen.getByText('SQL injection (boolean/error)')).toBeInTheDocument();
    expect(screen.getByText('Privilege escalation (BFLA)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Planned' }));
    expect(screen.queryByText('SQL injection (boolean/error)')).not.toBeInTheDocument();
    expect(screen.getByText('Privilege escalation (BFLA)')).toBeInTheDocument();
  });
});

describe('EndpointDependencyMap', () => {
  it('renders upstream prerequisites, target endpoint, and downstream impact', () => {
    render(<EndpointDependencyMap dependency={MOCK_ENDPOINT_DEPENDENCY} />);
    expect(screen.getByText('Endpoint dependency map')).toBeInTheDocument();
    expect(screen.getByText('POST /api/auth/login')).toBeInTheDocument();
    expect(screen.getByText('/api/orders/{id}/refund')).toBeInTheDocument();
    expect(screen.getByText('Billing ledger')).toBeInTheDocument();
  });
});

describe('SafeProofPrompt', () => {
  it('explains the proof is safe (alert(1)) and requires explicit confirmation before enabling Run safe proof', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<SafeProofPrompt request={MOCK_SAFE_PROOF_REQUEST} onConfirm={onConfirm} />);

    expect(screen.getByText(/This proof is safe/)).toBeInTheDocument();
    expect(screen.getByText('alert(1)')).toBeInTheDocument();
    const btn = screen.getByRole('button', { name: 'Run safe proof' });
    expect(btn).toBeDisabled();

    await userEvent.click(screen.getByRole('checkbox', { name: /I confirm running this safe proof check/ }));
    expect(btn).toBeEnabled();
    await userEvent.click(btn);
    expect(onConfirm).toHaveBeenCalledWith({ proof_id: 'proof_xss_01', confirmed: true });
  });
});
