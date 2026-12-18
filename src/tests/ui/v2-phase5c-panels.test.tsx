import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EpFindingsPanel } from '@/features/ai-pentest/components/v2/panels/EpFindingsPanel';
import { FinalReportView } from '@/features/ai-pentest/components/v2/panels/FinalReportView';
import { mergeRun } from '@/features/ai-pentest/utils/run-events';
import { STATIC_EDGES, STATIC_NODES } from '@/features/ai-pentest/utils/run-node-template';
import { displayPhase } from '@/features/ai-pentest/utils/surface-source';
import type { EpFindings, FinalReport } from '@/features/ai-pentest/types';
import { makeRun } from './fixtures';

describe('EpFindingsPanel', () => {
  it('renders a clear empty state when there are zero detected findings', () => {
    const empty: EpFindings = {
      version: 'v1',
      endpoint: { id: 'ep:0', path: '/admin/users' },
      findings: [],
      counts: { candidates: 0, verified: 0, unverified: 0 },
    };
    render(<EpFindingsPanel epFindings={empty} />);
    expect(screen.getByText(/No findings were detected for this endpoint/i)).toBeInTheDocument();
    expect(screen.getByText('0 verified')).toBeInTheDocument();
  });

  it('renders one or many verified findings, omits unverified ones, and links step_id evidence', async () => {
    const user = userEvent.setup();
    const onSelectStep = vi.fn();
    const data: EpFindings = {
      version: 'v1',
      endpoint: { id: 'ep:0', path: '/admin/users' },
      findings: [
        {
          finding_id: 'F-S1-T-SQLI-ERROR',
          step_id: 'S1',
          test_id: 'T-SQLI-ERROR',
          severity: 'high',
          title: 'SQL injection (error-based probe)',
          owasp: 'A03:2021-Injection',
          description: 'Database error signature observed.',
          evidence: { step_id: 'S1', method: 'GET', path: '/admin/users', status_code: 500 },
          verified: true,
          verification_reason: 'consistent_with_stored_evidence',
        },
        {
          finding_id: 'F-S2-T-XSS-REFLECTED',
          step_id: 'S2',
          test_id: 'T-XSS-REFLECTED',
          severity: 'medium',
          title: 'Reflected XSS probe',
          owasp: 'A03:2021-Injection',
          description: 'Marker reflected.',
          evidence: { step_id: 'S2', method: 'GET', path: '/admin/users', status_code: 200 },
          verified: true,
          verification_reason: 'consistent_with_stored_evidence',
        },
        {
          finding_id: 'F-S3-UNVERIFIED',
          step_id: 'S3',
          test_id: 'T-LOGGING-GAP',
          severity: 'low',
          title: 'Should not render',
          owasp: 'A09:2021',
          description: 'Unverified item',
          evidence: { step_id: 'S3', method: 'GET', path: '/admin/users', status_code: 200 },
          verified: false,
          verification_reason: 'signal_not_reproduced_in_evidence',
        },
      ],
      counts: { candidates: 3, verified: 2, unverified: 1 },
    };

    render(<EpFindingsPanel epFindings={data} onSelectStep={onSelectStep} />);
    expect(screen.getByText('2 verified')).toBeInTheDocument();
    expect(screen.getByText('HIGH')).toBeInTheDocument();
    expect(screen.getByText('MEDIUM')).toBeInTheDocument();
    expect(screen.getByText('SQL injection (error-based probe)')).toBeInTheDocument();
    expect(screen.getByText('Reflected XSS probe')).toBeInTheDocument();
    expect(screen.queryByText('Should not render')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Evidence: S1/i }));
    expect(onSelectStep).toHaveBeenCalledWith('S1');
  });

  it('handles unknown severity values safely without throwing', () => {
    render(
      <EpFindingsPanel
        epFindings={{
          version: 'v1',
          findings: [
            {
              finding_id: 'F-S1',
              step_id: 'S1',
              test_id: 'T-CUSTOM',
              severity: 'weird_level',
              title: 'Custom finding',
              owasp: 'A05:2021',
              description: 'Details',
              verified: true,
            },
          ],
        }}
      />,
    );
    expect(screen.getByText('WEIRD_LEVEL')).toBeInTheDocument();
    expect(screen.getByText('Custom finding')).toBeInTheDocument();
  });
});

describe('FinalReportView', () => {
  it('returns null when report is null or undefined', () => {
    const { container } = render(<FinalReportView report={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('handles partial report data gracefully', () => {
    render(<FinalReportView report={{ target: { id: 't1', host: 'api.example.test' } }} />);
    expect(screen.getByText(/Final Report — api\.example\.test/i)).toBeInTheDocument();
    expect(screen.getByText(/Architecture summary unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/No endpoints were tested in this run/i)).toBeInTheDocument();
  });

  it('renders full structured final report conclusion view', () => {
    const report: FinalReport = {
      version: 'v1',
      generated_at: '2026-12-11T10:00:00+00:00',
      target: { id: 't1', host: 'acme.test' },
      scope: { included: ['/admin/*'], excluded: ['/logout'], allowed_origins: ['https://acme.test'] },
      phases_run: ['begin', 'ep_execute_tests', 'ep_verify_findings', 'final_report'],
      architecture_summary: { present: true, components_count: 2, flows_count: 1 },
      endpoints_tested: [{ id: 'ep:0', method: 'GET', path: '/admin/users', category: 'admin' }],
      findings: [],
      findings_summary: { critical: 0, high: 1, medium: 0, low: 0, info: 0, total: 1 },
      steps_skipped_or_rejected: [
        { step_id: 'S2', test_id: 'T-PRIVESC-VERTICAL', status: 'rejected', reason: 'approval_decision:skip_risky' },
      ],
      cost_spent_usd: '0.12500000',
    };
    render(<FinalReportView report={report} />);
    expect(screen.getByText(/Assessment concluded/i)).toBeInTheDocument();
    expect(screen.getByText('$0.12500000')).toBeInTheDocument();
    expect(screen.getByText('1 detected · 0 verified')).toBeInTheDocument();
    expect(screen.getByText('/admin/*')).toBeInTheDocument();
    expect(screen.getByText('2 components, 1 data flows mapped.')).toBeInTheDocument();
    expect(screen.getByText('/admin/users')).toBeInTheDocument();
    expect(screen.getByText('approval_decision:skip_risky')).toBeInTheDocument();
  });
});

describe('FinalReportView coverage line', () => {
  const base = { target: { id: 't1', host: 'acme.test' }, findings_summary: { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 } };

  it('shows the blocked reason, an incomplete badge and a not-clean zero when coverage is incomplete', () => {
    render(
      <FinalReportView
        report={{ ...base, coverage: { outcome: 'incomplete', reason: 'target_ip_not_whitelisted', message: 'Tests blocked: target IP not in whitelist', counts: {}, clean: false } }}
      />,
    );
    expect(screen.getByText('Tests blocked: target IP not in whitelist')).toBeInTheDocument();
    expect(screen.getByText('Assessment incomplete')).toBeInTheDocument();
    expect(screen.queryByText(/Assessment concluded/i)).not.toBeInTheDocument();
    expect(screen.getByText('0 detected · 0 verified (not a clean result)')).toBeInTheDocument();
  });

  it('shows the authentication-rejected line for a completed run with inconclusive tests', () => {
    render(
      <FinalReportView
        report={{ ...base, coverage: { outcome: 'completed', reason: null, message: 'Tests inconclusive: authentication rejected', counts: {}, clean: false } }}
      />,
    );
    expect(screen.getByText('Tests inconclusive: authentication rejected')).toBeInTheDocument();
    expect(screen.getByText(/Assessment concluded/i)).toBeInTheDocument();
  });

  it('shows no coverage line and a plain zero when coverage is clean or absent', () => {
    const { rerender } = render(
      <FinalReportView report={{ ...base, coverage: { outcome: 'completed', reason: null, message: null, counts: {}, clean: true } }} />,
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('0 detected · 0 verified')).toBeInTheDocument();
    rerender(<FinalReportView report={base} />);
    expect(screen.getByText('0 detected · 0 verified')).toBeInTheDocument();
  });
});

describe('mergeRun, node template, and phase mapping for B5', () => {
  it('mergeRun preserves ep_findings and final_report across non-detail updates', () => {
    const detailRun = makeRun({
      id: 'r1',
      status: 'COMPLETED',
      ep_findings: { version: 'v1', endpoint: {}, findings: [], counts: { candidates: 0, verified: 0, unverified: 0 } },
      final_report: {
        version: 'v1',
        generated_at: '2026-12-11T10:00:00Z',
        target: { id: 't1', host: 'acme.test' },
        scope: { included: [], excluded: [], allowed_origins: [] },
        phases_run: [],
        architecture_summary: { present: false, components_count: 0, flows_count: 0 },
        endpoints_tested: [],
        findings: [],
        findings_summary: { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 },
        steps_skipped_or_rejected: [],
        cost_spent_usd: '0.00000000',
      },
    });
    const merged = mergeRun(detailRun, makeRun({ id: 'r1', status: 'COMPLETED' }));
    expect(merged.ep_findings).toEqual(detailRun.ep_findings);
    expect(merged.final_report).toEqual(detailRun.final_report);
  });

  it('includes ep_verify_findings and final_report in node template and phase mapping', () => {
    const ids = new Set(STATIC_NODES.map((n) => n.id));
    expect(ids.has('ep_verify_findings')).toBe(true);
    expect(ids.has('final_report')).toBe(true);
    const edgeIds = new Set(STATIC_EDGES.map((e) => e.id));
    expect(edgeIds.has('ep_execute_tests>ep_verify_findings')).toBe(true);
    expect(edgeIds.has('ep_verify_findings>final_report')).toBe(true);
    expect(edgeIds.has('final_report>finish')).toBe(true);
    expect(displayPhase('VERIFICATION')).toBe('attack');
    expect(displayPhase('REPORT')).toBe('report');
  });
});
