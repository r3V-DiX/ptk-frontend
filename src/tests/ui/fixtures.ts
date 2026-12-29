import type { AgentRun, FindingDetail } from '@/features/ai-pentest/types';

export function makeRun(over: Partial<AgentRun> = {}): AgentRun {
  return {
    id: 'arun_92f3b1c07d4e5a68',
    target_id: 't1',
    org_id: 'org_1',
    created_by: 'user_1',
    status: 'ATTACK_PLANNING',
    current_phase: 'Executing Mutations',
    progress_percent: 54,
    application_domain: 'api.example.com',
    detected_frameworks: [],
    surface_map: { target_id: 't1', base_url: 'https://api.example.com', endpoints: {} },
    role_boundary_matrix: {},
    findings_count: 0,
    options: { mode: 'read_only' },
    error_message: null,
    started_at: '2026-01-01T10:00:00Z',
    completed_at: null,
    ...over,
  };
}

export function makeFinding(over: Partial<FindingDetail> = {}): FindingDetail {
  return {
    id: 'f1',
    title: 'Broken object-level authorization',
    severity: 'high',
    cvss: null,
    owasp_category: null,
    endpoint: '/api/projects/42',
    method: 'GET',
    description: 'A viewer read another project.',
    impact: null,
    remediation: null,
    verified: true,
    status: 'open',
    ...over,
  };
}

export const TARGETS = [
  { id: 't1', host: 'api.example.com', is_verified: true },
  { id: 't2', host: 'shop.example.com', is_verified: false },
];
