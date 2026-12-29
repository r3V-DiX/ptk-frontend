import React, { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FindingDetailDrawer } from '@/features/ai-pentest/components/FindingDetailDrawer';
import { NodeDetailPanel } from '@/features/ai-pentest/components/v2/NodeDetailPanel';
import { PublicDiscoveryPanel } from '@/features/ai-pentest/components/v2/panels/PublicDiscoveryPanel';
import { BusinessContextPanel } from '@/features/ai-pentest/components/v2/panels/BusinessContextPanel';
import { MasterTestPlanPanel } from '@/features/ai-pentest/components/v2/panels/MasterTestPlanPanel';
import { EndpointDependencyMap } from '@/features/ai-pentest/components/v2/panels/EndpointDependencyMap';
import { SafeProofPrompt } from '@/features/ai-pentest/components/v2/prompts/SafeProofPrompt';
import { MOCK_ENDPOINT_DEPENDENCY, MOCK_MASTER_TEST_PLAN, MOCK_PUBLIC_DISCOVERY, MOCK_SAFE_PROOF_REQUEST } from '@/features/ai-pentest/mock/v2-part-d-mock';
import { describeNode } from '@/features/ai-pentest/utils/node-detail';
import { applyNodeEvent, EMPTY_NODES, nodeViews } from '@/features/ai-pentest/utils/run-nodes';
import { buildTemplate } from '@/features/ai-pentest/utils/run-node-template';
import type { BusinessContext, FindingDetail } from '@/features/ai-pentest/types';

const REAL_BUSINESS_CONTEXT: BusinessContext = {
  schema_version: '1.0',
  observed_facts: {
    target_host: 'app.example.test',
    environment: 'staging',
    approved_hosts: ['app.example.test'],
    endpoint_count: 14,
    endpoint_categories: { orders: 5, auth: 3 },
    configured_auth_roles: ['user', 'admin'],
    login_outcome: 'SUCCESS',
  },
  application_purpose_analysis: {
    application_purpose: 'Multi-tenant B2B order management portal with role-based billing and customer administration.',
    application_category: 'saas_b2b',
    target_audience: 'B2B operations teams',
    confidence: 'high',
    supporting_sources: ['/api/orders', '/api/admin/users'],
    unknown_areas: [],
  },
  business_logic_analysis: {
    identified_workflows: [
      {
        workflow_name: 'Order checkout & refund',
        description: 'Creates orders, applies promo codes, and issues partial refunds.',
        involved_endpoints: ['POST /api/orders', 'POST /api/orders/{id}/refund'],
        inferred_roles: ['user', 'admin'],
        security_relevance: 'high',
        supporting_sources: ['/api/orders'],
      },
    ],
    inferred_user_roles: ['user', 'admin'],
    important_functionality: ['Order management'],
    sensitive_business_operations: ['Partial refund issuance'],
    security_relevant_context: ['Cross-tenant order IDOR risk'],
    confidence: 'medium',
    supporting_sources: ['/api/orders'],
    unknown_areas: ['Internal webhook secret rotation'],
  },
  generated_at: '2026-12-09T10:02:15Z',
};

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

describe('BusinessContextPanel', () => {
  it('renders real-shape business context as strictly read-only', () => {
    const { container } = render(<BusinessContextPanel context={REAL_BUSINESS_CONTEXT} />);
    expect(screen.getByText('Business context')).toBeInTheDocument();
    expect(screen.getByText('app.example.test')).toBeInTheDocument();
    expect(screen.getByText('14 endpoints')).toBeInTheDocument();
    expect(screen.getByText(/Multi-tenant B2B order management portal/)).toBeInTheDocument();
    expect(screen.getByText('Order checkout & refund')).toBeInTheDocument();
    expect(screen.getByText('high relevance')).toBeInTheDocument();
    expect(screen.getByText('Partial refund issuance')).toBeInTheDocument();
    expect(container.querySelectorAll('input, textarea, select')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Copy all' })).toBeInTheDocument();
  });

  it('copies formatted business context to clipboard when Copy all is clicked', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<BusinessContextPanel context={REAL_BUSINESS_CONTEXT} />);
    await user.click(screen.getByRole('button', { name: 'Copy all' }));

    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = writeText.mock.calls[0][0] as string;
    expect(copied).toContain('# Business context');
    expect(copied).toContain('## Observed');
    expect(copied).toContain('- Target: app.example.test');
    expect(copied).toContain('- Endpoints: 14');
    expect(copied).toContain('## Application purpose');
    expect(copied).toContain('Multi-tenant B2B order management portal');
    expect(copied).toContain('### Inferred workflows (');
    expect(copied).toContain('- **Order checkout & refund** (high relevance)');
    expect(copied).toContain('### Sensitive operations');
    expect(copied).toContain('- Partial refund issuance');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('handles null context and shows Phase 3 warning when requested', () => {
    const { rerender } = render(<BusinessContextPanel context={null} />);
    expect(screen.getByText('Business context is not available yet.')).toBeInTheDocument();

    rerender(<BusinessContextPanel context={null} phase3Warning />);
    expect(screen.getByRole('status')).toHaveTextContent(/Business analysis did not produce context/);
  });

  it('handles partial data and unknown fields without crashing', () => {
    const partialWithUnknown = {
      extra_top_level: { nested: true },
      application_purpose_analysis: {
        application_purpose: 'Internal analytics dashboard',
        confidence: 'experimental_value',
        future_field: 42,
      },
      business_logic_analysis: {
        identified_workflows: [
          {
            workflow_name: 'CSV export',
            security_relevance: 'critical_custom',
            inferred_roles: ['analyst', 123],
            unexpected_nested: ['ignored'],
          },
          null,
        ],
      },
    } as unknown as Record<string, unknown>;

    render(<BusinessContextPanel context={partialWithUnknown} />);
    expect(screen.getByText('Internal analytics dashboard')).toBeInTheDocument();
    expect(screen.getAllByText('unknown confidence').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('CSV export')).toBeInTheDocument();
    expect(screen.getByText('unknown relevance')).toBeInTheDocument();
    expect(screen.getByText('analyst')).toBeInTheDocument();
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

describe('NodeDetailPanel evidence & verification', () => {
  it('displays evidence & verification state and opens FindingDetailDrawer', async () => {
    const template = buildTemplate([{ id: 'orders', name: 'Orders' }]);
    const nodes = applyNodeEvent(EMPTY_NODES, {
      node_id: 'orders.ver',
      branch: 'ep:orders',
      state: 'done',
      sub_status: 'Verified',
      progress: 100,
      started_at: '2026-12-09T10:00:00Z',
      ended_at: '2026-12-09T10:00:12Z',
      seq: 1,
    });
    const detail = describeNode(template, nodeViews(template, nodes), 'orders.ver');
    const finding: FindingDetail = {
      id: 'f_1',
      title: 'IDOR on GET /api/orders',
      severity: 'high',
      status: 'open',
      endpoint: '/api/orders',
      method: 'GET',
      description: 'Low-privilege user can read another tenant order.',
      curl_poc: 'curl -s https://app.example.test/api/orders/42',
      cvss: 7.5,
      owasp_category: 'API1:2023',
      impact: 'Cross-tenant read',
      remediation: 'Enforce tenant check',
      verified: true,
    };

    function Harness() {
      const [open, setOpen] = useState<FindingDetail | null>(null);
      return (
        <>
          <NodeDetailPanel
            detail={detail}
            evidence={{ status: 'collected', requestsCount: 4, screenshotsCount: 1, verificationStatus: 'verified', finding }}
            onOpenFinding={setOpen}
            onClose={() => undefined}
          />
          <FindingDetailDrawer finding={open} isOpen={open !== null} onClose={() => setOpen(null)} />
        </>
      );
    }

    render(<Harness />);
    expect(screen.getByText('4 requests · 1 screenshots')).toBeInTheDocument();
    expect(screen.getAllByText('Verified').length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: /Inspect finding & evidence/i }));
    expect(screen.getByText('IDOR on GET /api/orders')).toBeInTheDocument();
  });
});
