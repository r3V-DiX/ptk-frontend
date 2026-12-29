import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));
vi.mock('@/features/findings/services/findings.service', () => ({
  findingsAPI: {
    getRemediation: vi.fn().mockResolvedValue({
      what_it_means: 'Cross-tenant read access.',
      steps: ['Validate ownership on query'],
      verify: 'curl -s https://example.test/api/orders/1',
      model: 'claude-test',
    }),
  },
}));

import { FindingDetailDrawer } from '@/features/ai-pentest/components/FindingDetailDrawer';
import type { FindingDetail } from '@/features/ai-pentest/types';

const BASE_FINDING: FindingDetail = {
  id: 'f-modal-1',
  test_id: 'TEST-BOLA-01',
  title: 'Broken Object Level Authorization on Orders',
  severity: 'high',
  cvss: 7.5,
  cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
  cvss_basis: 'Authenticated user can read another tenant order.',
  owasp_category: 'API1:2023',
  cwe_id: 'CWE-639',
  cwe_name: 'Authorization Bypass Through User-Controlled Key',
  endpoint: '/api/orders/42',
  method: 'GET',
  description: 'Low-privilege user accessed order 42 belonging to another account.',
  impact: 'Unauthorized disclosure of customer order records.',
  remediation: 'Enforce tenant ownership check before returning order data.',
  curl_poc: 'curl -H "Authorization: Bearer SECRET_TOKEN" https://app.example.test/api/orders/42',
  verification_status: 'CONFIRMED',
  verified: true,
  observation: {
    status_code: 200,
    body_sha256: 'sha256:abcdef123456',
    summary: 'Returned order 42',
    matched: true,
  },
  retest: {
    performed: true,
    same_result: true,
    status_code: 200,
    reason: 'Independent probe reproduced cross-tenant read.',
  },
  status: 'open',
};

describe('FindingDetailDrawer redesigned modal', () => {
  it('renders as an accessible centered dialog with fixed sizing and closes on Escape and Close button', async () => {
    const onClose = vi.fn();
    render(<FindingDetailDrawer finding={BASE_FINDING} isOpen onClose={onClose} onRetest={vi.fn()} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.className).toContain('h-[min(90vh,780px)]');
    expect(dialog.className).toContain('max-w-[1100px]');
    expect(screen.getByText('Broken Object Level Authorization on Orders')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Close finding details' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('navigates across Overview, Evidence, Verification, and Remediation tabs and excludes internal job metadata', async () => {
    const onRetest = vi.fn();
    const written: string[] = [];
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(async (t: string) => {
      written.push(t);
    });

    const linkedTest = {
      id: 't1',
      test_id: 'TEST-BOLA-01',
      agent_run_id: 'arun_1',
      test_type: 'bola',
      category: 'authz',
      endpoint: '/api/orders/42',
      method: 'GET',
      role_tested: 'user',
      status: 'VERIFIED',
      request_data: {
        url: 'https://app.example.test/api/orders/42',
        method: 'GET',
        headers: { Accept: 'application/json' },
        order_id: '42',
        job_id: 'internal-job-should-not-show-as-param',
        endpoint_key: 'GET:/api/orders/{id}',
      },
      response_data: {
        status_code: 200,
        latency_ms: 42,
        headers: { 'Content-Type': 'application/json' },
        body: '{"order_id":42,"total":99.5}',
      },
      created_at: '2026-12-22T10:00:00Z',
      completed_at: '2026-12-22T10:00:02Z',
    };

    render(
      <FindingDetailDrawer
        finding={BASE_FINDING}
        isOpen
        onClose={vi.fn()}
        onRetest={onRetest}
        linkedTest={linkedTest as never}
      />,
    );

    // Default tab is Evidence when evidence exists
    expect(screen.getByText('Secrets and tokens are masked')).toBeInTheDocument();
    expect(screen.getByText('HTTP Exchange')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('internal-job-should-not-show-as-param');
    expect(document.body.textContent).not.toContain('SECRET_TOKEN');

    // Request / Response toggle & Copy in dark CodeViewer
    await user.click(screen.getByRole('tab', { name: 'Response' }));
    expect(document.body.textContent).toContain('HTTP 200');
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(written.length).toBeGreaterThan(0);

    // Overview tab: In plain English 3 cards + CVSS ring + Vector Copy + empty control state
    await user.click(screen.getByRole('tab', { name: 'Overview' }));
    expect(screen.getByText('What we found')).toBeInTheDocument();
    expect(screen.getByText('Why it matters')).toBeInTheDocument();
    expect(screen.getByText('What to do')).toBeInTheDocument();
    expect(screen.getByText('CVSS 3.1')).toBeInTheDocument();
    expect(screen.getByText('No control request was performed.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Copy Vector/i }));
    expect(written.some((t) => t.includes('CVSS:3.1/AV:N'))).toBe(true);

    // Verification tab: Timeline + Fingerprint + Retest results
    await user.click(screen.getByRole('tab', { name: 'Verification' }));
    expect(screen.getByText('Verification Timeline')).toBeInTheDocument();
    expect(screen.getByText('Detected')).toBeInTheDocument();
    expect(screen.getByText('Validated')).toBeInTheDocument();
    expect(screen.getByText('Re-test')).toBeInTheDocument();
    expect(screen.getByText('Evidence Fingerprint')).toBeInTheDocument();
    expect(screen.getByText('sha256:abcdef123456')).toBeInTheDocument();

    // Remediation tab
    await user.click(screen.getByRole('tab', { name: 'Remediation' }));
    expect(screen.getByText('Security & Business Impact')).toBeInTheDocument();
    expect(screen.getByText('Remediation & Patch Guidance')).toBeInTheDocument();
    expect(screen.getAllByText('CWE-639').length).toBeGreaterThan(0);

    // Copy link in header
    await user.click(screen.getByRole('button', { name: 'Copy finding link' }));
    expect(written.some((t) => t.includes('finding=f-modal-1'))).toBe(true);

    // Footer Verify Fix button
    await user.click(screen.getByRole('button', { name: /Verify Fix/i }));
    expect(onRetest).toHaveBeenCalledWith('f-modal-1');
  });

  it('handles empty states and all finding statuses gracefully', () => {
    const statuses: Array<{ status: FindingDetail['status']; label: string }> = [
      { status: 'candidate', label: 'Verifying' },
      { status: 'validating', label: 'Verifying' },
      { status: 'false_positive', label: 'False Positive' },
      { status: 'accepted_risk', label: 'Accepted Risk' },
      { status: 'fixed', label: 'Remediated' },
    ];

    for (const s of statuses) {
      const emptyFinding: FindingDetail = {
        id: `empty-${s.status}`,
        title: `Finding ${s.status}`,
        severity: 'low',
        cvss: null,
        owasp_category: null,
        endpoint: null,
        method: null,
        description: null,
        impact: null,
        remediation: null,
        verified: false,
        status: s.status,
      };
      const { unmount } = render(<FindingDetailDrawer finding={emptyFinding} isOpen onClose={vi.fn()} />);
      expect(screen.getAllByText(s.label).length).toBeGreaterThan(0);
      expect(screen.getByText('N/A')).toBeInTheDocument();
      expect(screen.getByText('No control request was performed.')).toBeInTheDocument();
      unmount();
    }
  });
});
