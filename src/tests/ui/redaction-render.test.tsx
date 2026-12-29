import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));
vi.mock('@/features/findings/services/findings.service', () => ({ findingsAPI: { getRemediation: vi.fn() } }));

import { TestInspectSheet } from '@/features/ai-pentest/components/run/TestInspectSheet';
import { FindingDetailDrawer } from '@/features/ai-pentest/components/FindingDetailDrawer';
import { ActivityEntry } from '@/features/ai-pentest/components/run/ActivityEntry';
import { LiveActivityRow } from '@/features/ai-pentest/components/run/LiveActivityRow';
import { EndpointInspectSheet } from '@/features/ai-pentest/components/run/EndpointInspectSheet';
import { GraphTab } from '@/features/ai-pentest/components/run/GraphTab';
import { RunResult } from '@/features/ai-pentest/components/run/RunResult';
import { CoverageEvidenceDrawer } from '@/features/ai-pentest/components/coverage/CoverageEvidenceDrawer';
import { CoverageLedgerTable } from '@/features/ai-pentest/components/coverage/CoverageLedgerTable';
import { makeRun } from './fixtures';

const SECRETS = ['SECRETBEARER', 'SECRETCOOKIE', 'SECRETPASS', 'SECRETQUERY', 'SECRETRESP', 'SECRETLOG', 'SECRETEVID', 'SECRETERR'];
const CURL = `curl -H 'Authorization: Bearer SECRETBEARER' -H 'Cookie: sid=SECRETCOOKIE' -d '{"password":"SECRETPASS","user":"alice"}' 'https://x.test/api/orders/2?access_token=SECRETQUERY&page=1'`;

const written: string[] = [];
beforeEach(() => {
  written.length = 0;
});

/** user-event installs its own clipboard, so the spy goes on after setup. */
function userWithClipboard() {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(async (t: string) => { written.push(t); });
  return user;
}

function expectClean(text: string) {
  for (const s of SECRETS) expect(text, `${s} leaked`).not.toContain(s);
}
const page = () => document.body.textContent ?? '';

const test = {
  id: 't1', test_id: 'TEST-001', agent_run_id: 'arun_0123456789abcdef', test_type: 'bola', category: 'authz', method: 'GET', endpoint: '/api/orders/2?access_token=SECRETQUERY',
  role_tested: 'user', baseline_role: 'admin', status: 'VERIFIED', hypothesis: 'Reuse token=SECRETEVID on the order', error_message: 'upstream rejected password=SECRETERR',
  request_data: { url: 'https://x.test/api/orders/2', headers: { Authorization: 'Bearer SECRETBEARER', Cookie: 'sid=SECRETCOOKIE', Accept: 'application/json' }, json_data: { password: 'SECRETPASS', name: 'alice' } },
  response_data: { status_code: 200, headers: { 'Set-Cookie': 'sid=SECRETRESP; Path=/' }, body: '{"access_token":"SECRETRESP","id":2}' },
  evidence: { token: 'SECRETEVID', note: 'visible note' }, poc_curl: CURL,
};

describe('secrets are hidden in rendered evidence', () => {
  it('test inspector: request, response, evidence, cURL, error, hypothesis', async () => {
    render(<TestInspectSheet test={test as never} status={'VERIFIED' as never} canRetest onRetest={vi.fn()} onClose={vi.fn()} />);
    expectClean(page());
    expect(page()).toContain('Accept: application/json');
    expect(page()).toContain('visible note');
    expect(page()).toContain('HTTP 200');
    // Copy buttons copy exactly what is shown.
    const user = userWithClipboard();
    for (const b of screen.getAllByRole('button', { name: 'Copy' })) await user.click(b);
    expect(written.length).toBeGreaterThan(0);
    for (const t of written) expectClean(t);
    expect(written.some((t) => t.includes('https://x.test/api/orders/2'))).toBe(true);
  });

  it('finding drawer: cURL, response evidence, linked request/response, copy', async () => {
    const finding = {
      id: 'f1', title: 'BOLA', severity: 'high', status: 'open', description: 'Bearer leak password=SECRETPASS in text', method: 'GET', endpoint: '/api/orders/2?access_token=SECRETQUERY',
      curl_poc: CURL, response_evidence: { status: 200, headers: {}, body: 'Set-Cookie: sid=SECRETRESP; Path=/' }, impact: 'token=SECRETEVID exposed', remediation: 'rotate api_key=SECRETLOG',
    };
    render(<FindingDetailDrawer finding={finding as never} isOpen onClose={vi.fn()} linkedTest={test as never} />);
    expectClean(page());
    expect(page()).toContain('alice');
    const user = userWithClipboard();
    for (const b of screen.getAllByRole('button').filter((x) => /copy/i.test(x.textContent ?? '') && !/vector/i.test(x.textContent ?? ''))) await user.click(b);
    expect(written.length).toBeGreaterThan(0);
    for (const t of written) expectClean(t);
  });

  it('activity: message and expanded details', async () => {
    const log = { id: 'l1', agent_run_id: 'r', timestamp: '2026-01-01T00:00:00', phase: 'EXECUTING', log_type: 'action', message: 'sent Authorization: Bearer SECRETBEARER to /api', payload: { headers: { Cookie: 'SECRETCOOKIE' }, token: 'SECRETLOG', status: 200 } };
    render(<ActivityEntry log={log as never} fresh={false} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /details/i }));
    expectClean(page());
    expect(page()).toContain('to /api');
    expect(page()).toContain('"status": 200');
  });

  it('activity: one-time codes in the message and details are hidden (what PDF print renders)', async () => {
    const log = { id: 'l3', agent_run_id: 'r', timestamp: '2026-01-01T00:00:00', phase: 'EXECUTING', log_type: 'action', message: 'posted {"otp":"SECRETOTP1","user":"alice"} to /login', payload: { credentials: { otp: 'SECRETOTP2', username: 'alice' }, totp: 'SECRETOTP3', has_otp: true } };
    render(<ActivityEntry log={log as never} fresh={false} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /details/i }));
    for (const s of ['SECRETOTP1', 'SECRETOTP2', 'SECRETOTP3']) expect(page(), `${s} leaked`).not.toContain(s);
    expect(page()).toContain('to /login');
    expect(page()).toContain('"has_otp": true');
  });

  it('overview live row', () => {
    const log = { id: 'l2', agent_run_id: 'r', timestamp: '2026-01-01T00:00:00', phase: 'X', log_type: 'observation', message: 'GET /api/orders?access_token=SECRETQUERY returned 200' };
    render(<LiveActivityRow log={log as never} fresh={false} />);
    expectClean(page());
    expect(page()).toContain('returned 200');
  });

  it('endpoint sheet: query params and sample urls', async () => {
    const endpoint = { key: 'k', method: 'GET', path: '/api/orders', category: 'orders', requires_auth: true, sensitivity_score: 3, query_params: { api_key: 'SECRETQUERY', page: '1' }, path_params: [], discovered_roles: [], response_status_codes: [200], raw_sample_urls: ['https://x.test/api/orders?access_token=SECRETQUERY&page=1'] };
    render(<EndpointInspectSheet endpoint={endpoint as never} onClose={vi.fn()} />);
    expectClean(page());
    expect(page()).toContain('"page": "1"');
    await userWithClipboard().click(screen.getByRole('button', { name: 'Copy' }));
    for (const t of written) expectClean(t);
  });

  it('graph node details', async () => {
    const graph = {
      nodes: [{ id: 'n1', agent_run_id: 'r', kind: 'fact', state: 'confirmed', title: 'Token seen', payload: { token: 'SECRETEVID', note: 'visible note' }, anchors: [] }],
      edges: [], metrics: { total_nodes: 1, total_edges: 0 },
    };
    render(<GraphTab graph={graph as never} isLoading={false} error={null} isLive={false} onRefresh={vi.fn()} findings={[]} onOpenFinding={vi.fn()} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /token seen/i }));
    expectClean(page());
    expect(page()).toContain('visible note');
  });

  it('failed run error message', () => {
    render(<RunResult run={makeRun({ status: 'FAILED', error_message: 'login failed: password=SECRETERR for user bob' }) as never} findingsCount={0} testsExecuted={0} endpointsMapped={0} />);
    expectClean(page());
    expect(page()).toContain('user bob');
  });

  it('coverage ledger: row, evidence drawer', () => {
    const entry = { id: 'c1', agent_run_id: 'r', surface: '/api/orders?token=SECRETEVID', method: 'GET', risk_area: 'bola', outcome: 'no_issue_found', evidence: 'Authorization: Bearer SECRETBEARER got 403', reason: 'password=SECRETPASS', finding_id: null };
    const { unmount } = render(<CoverageLedgerTable entries={[entry] as never} outcomeFilter="all" setOutcomeFilter={vi.fn()} riskFilter="all" setRiskFilter={vi.fn()} searchQuery="" setSearchQuery={vi.fn()} onSelectEntry={vi.fn()} selectedEntryId={undefined} />);
    expectClean(page());
    expect(page()).toContain('got 403');
    unmount();
    render(<CoverageEvidenceDrawer entry={entry as never} isOpen onClose={vi.fn()} />);
    expectClean(page());
    expect(page()).toContain('got 403');
  });
});
