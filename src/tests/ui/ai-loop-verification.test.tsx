// Path: src/tests/ui/ai-loop-verification.test.ts
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FindingDetailDrawer } from '@/features/ai-pentest/components/FindingDetailDrawer';
import type { AgentRunFindingResponse, FindingDetail } from '@/features/ai-pentest/types';
import { findingFromEvent, mapApiFinding } from '@/features/ai-pentest/utils/finding-mapper';
import { getVerificationDisplay, normalizeVerificationStatus } from '@/features/ai-pentest/utils/verification-status';

function makeApiFinding(overrides: Partial<AgentRunFindingResponse> = {}): AgentRunFindingResponse {
  return {
    id: 'f-1',
    scan_id: 'scan-1',
    title: 'Test finding',
    severity: 'high',
    status: 'open',
    tool: 'pentest_agent',
    description: 'Description',
    evidence: 'Evidence text',
    meta_info: null,
    created_at: '2026-01-01T00:00:00Z',
    cwe_id: 'CWE-639',
    owasp_category: 'API1:2023',
    cvss: null,
    endpoint: '/api/orders/1',
    method: 'GET',
    curl_poc: null,
    ...overrides,
  };
}

describe('verification-status.ts', () => {
  it('treats legacy VERIFIED or missing status as DETECTED', () => {
    expect(normalizeVerificationStatus({})).toBe('DETECTED');
    expect(normalizeVerificationStatus({ verification_status: 'VERIFIED' })).toBe('DETECTED');
    expect(getVerificationDisplay({ verification_status: undefined }).label).toBe('Detected');
  });

  it('returns CONFIRMED only when retest succeeded and control did not match', () => {
    expect(
      normalizeVerificationStatus({
        verification_status: 'CONFIRMED',
        retest: { performed: true, same_result: true },
        control: { matched: false },
      }),
    ).toBe('CONFIRMED');

    expect(
      normalizeVerificationStatus({
        verification_status: 'CONFIRMED',
        retest: { performed: true, same_result: false },
      }),
    ).toBe('INCONCLUSIVE');

    expect(
      normalizeVerificationStatus({
        verification_status: 'CONFIRMED',
        retest: { performed: true, same_result: true },
        control: { matched: true },
      }),
    ).toBe('INCONCLUSIVE');
  });
});

describe('finding-mapper.ts contract fields', () => {
  it('sets verified: true only when verification_status is CONFIRMED and backend did not mark verified: false', () => {
    const confirmed = mapApiFinding(
      makeApiFinding({
        verification_status: 'CONFIRMED',
        verified: true,
        retest: { performed: true, same_result: true },
        control: { status_code: 403, matched: false },
      }),
    );
    expect(confirmed.verification_status).toBe('CONFIRMED');
    expect(confirmed.verified).toBe(true);
    expect(confirmed.stage).toBe('verified');

    const detected = mapApiFinding(
      makeApiFinding({
        verification_status: 'DETECTED',
        verified: true,
      }),
    );
    expect(detected.verification_status).toBe('DETECTED');
    expect(detected.verified).toBe(false);

    const inconclusive = mapApiFinding(
      makeApiFinding({
        verification_status: 'INCONCLUSIVE',
      }),
    );
    expect(inconclusive.verification_status).toBe('INCONCLUSIVE');
    expect(inconclusive.verified).toBe(false);

    const legacy = mapApiFinding(makeApiFinding());
    expect(legacy.verification_status).toBe('DETECTED');
    expect(legacy.verified).toBe(false);
    expect(getVerificationDisplay(legacy).label).toBe('Detected');
  });

  it('maps contract evidence, cvss object, credential_exposure, and ai_loop fields', () => {
    const mapped = mapApiFinding(
      makeApiFinding({
        test_id: 'T-AI-BOLA',
        source: 'ai_loop',
        hypothesis_id: 'hyp_1',
        verification_status: 'CONFIRMED',
        verified: true,
        cvss: { score: 8.1, vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N', basis: 'Cross-tenant write' } as unknown as number,
        control: { status_code: 403, matched: false, summary: 'Denied for baseline' },
        observation: { status_code: 200, matched: true, summary: 'Allowed for user B' },
        retest: { performed: true, same_result: true },
        credential_exposure: { explanation: 'Bearer token exposed in response body' },
      }),
    );

    expect(mapped.test_id).toBe('T-AI-BOLA');
    expect(mapped.source).toBe('ai_loop');
    expect(mapped.hypothesis_id).toBe('hyp_1');
    expect(mapped.cvss).toBe(8.1);
    expect(mapped.cvss_vector).toBe('CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N');
    expect(mapped.cvss_basis).toBe('Cross-tenant write');
    expect(mapped.control).toEqual({ status_code: 403, matched: false, summary: 'Denied for baseline' });
    expect(mapped.observation).toEqual({ status_code: 200, matched: true, summary: 'Allowed for user B' });
    expect(mapped.retest).toEqual({ performed: true, same_result: true });
    expect(mapped.credential_exposure).toBe('Bearer token exposed in response body');
  });

  it('derives verified from verification_status in findingFromEvent', () => {
    const evt = findingFromEvent({ title: 'Live BOLA', verification_status: 'DETECTED' }, 'tmp-1');
    expect(evt.verification_status).toBe('DETECTED');
    expect(evt.verified).toBe(false);
  });
});

describe('FindingDetailDrawer ai_loop and legacy rendering', () => {
  it('shows AI proposed, code verified and all ai_loop evidence for CONFIRMED finding', () => {
    const confirmedAi = mapApiFinding(
      makeApiFinding({
        test_id: 'T-AI-BOLA',
        source: 'ai_loop',
        hypothesis_id: 'hyp-drawer-1',
        predicate: { name: 'cross_tenant_write', matched: true },
        llm_verdict: 'supported',
        verification_status: 'CONFIRMED',
        verified: true,
        control: { status_code: 403, structure_hash: 'json:err', summary: 'Owner baseline denied', matched: false },
        observation: {
          status_code: 200,
          structure_hash: 'json:order',
          summary: 'Allowed for user_b',
          matched_fields: ['order_id'],
          matched: true,
        },
        retest: { performed: true, same_result: true, status_code: 200 },
      }),
    );

    render(<FindingDetailDrawer finding={confirmedAi} isOpen onClose={() => {}} />);

    expect(screen.getAllByText('AI proposed, code verified').length).toBeGreaterThan(0);
    expect(screen.getByText('hyp-drawer-1')).toBeInTheDocument();
    expect(screen.getByText(/cross_tenant_write/)).toBeInTheDocument();
    expect(screen.getByText('supported')).toBeInTheDocument();
    expect(screen.getByText('Control vs Test Observation')).toBeInTheDocument();
    expect(screen.getByText('Independent Re-test Result')).toBeInTheDocument();
    expect(screen.queryByText(/needs manual confirmation/i)).toBeNull();
  });

  it('shows Needs manual confirmation for DETECTED ai_loop finding and never AI proposed, code verified', () => {
    const detectedAi = mapApiFinding(
      makeApiFinding({
        test_id: 'T-AI-BOLA-2',
        source: 'ai_loop',
        hypothesis_id: 'hyp-drawer-2',
        predicate: { name: 'role_boundary', matched: true },
        llm_verdict: 'supported',
        verification_status: 'DETECTED',
        verified: false,
      }),
    );

    render(<FindingDetailDrawer finding={detectedAi} isOpen onClose={() => {}} />);

    expect(screen.getAllByText(/needs manual confirmation/i).length).toBeGreaterThan(0);
    expect(screen.queryByText('AI proposed, code verified')).toBeNull();
    expect(screen.getByText('Independent Re-test Result')).toBeInTheDocument();
  });

  it('renders legacy finding without new fields safely and without fake verified', () => {
    const legacy: FindingDetail = {
      id: 'legacy-1',
      title: 'Legacy SQLi',
      severity: 'high',
      cvss: null,
      owasp_category: null,
      endpoint: '/api/search',
      method: 'GET',
      description: 'Legacy description',
      impact: null,
      remediation: null,
      verified: false,
      status: 'open',
    };

    render(<FindingDetailDrawer finding={legacy} isOpen onClose={() => {}} />);

    expect(screen.getByText('Legacy SQLi')).toBeInTheDocument();
    expect(screen.getByText('Detected')).toBeInTheDocument();
    expect(screen.queryByText('Confirmed')).toBeNull();
    expect(screen.queryByText('AI proposed, code verified')).toBeNull();
  });
});
