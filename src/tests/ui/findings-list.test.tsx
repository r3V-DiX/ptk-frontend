import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FindingsTab } from '@/features/ai-pentest/components/run/FindingsTab';
import type { FindingDetail } from '@/features/ai-pentest/types';
import {
  filterFindings,
  getEvidenceSnippet,
  getNumericCvss,
  groupFindingsByTitle,
  sortFindings,
} from '@/features/ai-pentest/utils/findings-list';

function makeFinding(overrides: Partial<FindingDetail> = {}): FindingDetail {
  return {
    id: 'f-1',
    title: 'Sample Finding',
    severity: 'medium',
    status: 'open',
    description: 'Description',
    created_at: '2026-12-20T10:00:00Z',
    cwe_id: 'CWE-284',
    owasp_category: 'API1:2023',
    cvss: 5.3,
    endpoint: '/api/items',
    method: 'GET',
    curl_poc: undefined,
    impact: null,
    remediation: null,
    request_evidence: undefined,
    response_evidence: undefined,
    verified: false,
    verification_status: 'DETECTED',
    stage: 'verified',
    ...overrides,
  };
}

describe('findings-list pure utilities', () => {
  it('sorts by severity high->low, then CVSS desc, then newest', () => {
    const items = [
      makeFinding({ id: 'info', severity: 'info', cvss: 0.0, created_at: '2026-12-22T10:00:00Z' }),
      makeFinding({ id: 'low', severity: 'low', cvss: 3.1 }),
      makeFinding({ id: 'high-older', severity: 'high', cvss: 8.2, created_at: '2026-12-20T10:00:00Z' }),
      makeFinding({ id: 'high-newer', severity: 'high', cvss: 8.2, created_at: '2026-12-21T10:00:00Z' }),
      makeFinding({ id: 'high-higher-cvss', severity: 'high', cvss: 8.8, created_at: '2026-12-19T10:00:00Z' }),
      makeFinding({ id: 'crit', severity: 'critical', cvss: 9.8 }),
      makeFinding({ id: 'med', severity: 'medium', cvss: null }),
    ];

    const sorted = sortFindings(items, 'severity');
    expect(sorted.map((f) => f.id)).toEqual([
      'crit',
      'high-higher-cvss',
      'high-newer',
      'high-older',
      'med',
      'low',
      'info',
    ]);
  });

  it('supports cvss and newest sort modes', () => {
    const a = makeFinding({ id: 'a', severity: 'medium', cvss: 6.5, created_at: '2026-12-22T10:00:00Z' });
    const b = makeFinding({ id: 'b', severity: 'critical', cvss: 9.1, created_at: '2026-12-20T10:00:00Z' });
    const c = makeFinding({ id: 'c', severity: 'high', cvss: null, created_at: '2026-12-21T10:00:00Z' });

    expect(sortFindings([a, b, c], 'cvss').map((f) => f.id)).toEqual(['b', 'a', 'c']);
    expect(sortFindings([a, b, c], 'newest').map((f) => f.id)).toEqual(['a', 'c', 'b']);
  });

  it('groups duplicate titles only in severity sort mode', () => {
    const f1 = makeFinding({ id: 'f1', title: 'Admin endpoint accessible to a low-privilege role', endpoint: '/api/admin/audit-logs', severity: 'high', cvss: 8.0 });
    const f2 = makeFinding({ id: 'f2', title: 'Admin endpoint accessible to a low-privilege role', endpoint: '/api/admin/users', severity: 'high', cvss: 7.5 });
    const f3 = makeFinding({ id: 'f3', title: 'Missing HSTS', endpoint: '/', severity: 'medium', cvss: 4.0 });

    const sorted = sortFindings([f3, f2, f1], 'severity');
    const grouped = groupFindingsByTitle(sorted, 'severity');
    expect(grouped).toHaveLength(2);
    expect(grouped[0].findings.map((f) => f.id)).toEqual(['f1', 'f2']);
    expect(grouped[1].findings.map((f) => f.id)).toEqual(['f3']);

    const ungrouped = groupFindingsByTitle(sorted, 'cvss');
    expect(ungrouped).toHaveLength(3);
  });

  it('filters by severity and search query across title, endpoint, and CWE', () => {
    const items = [
      makeFinding({ id: '1', title: 'SQL Injection', severity: 'critical', endpoint: '/api/orders', cwe_id: 'CWE-89' }),
      makeFinding({ id: '2', title: 'BOLA on users', severity: 'high', endpoint: '/api/admin/users', cwe_id: 'CWE-639' }),
    ];

    expect(filterFindings(items, 'all', 'cwe-89').map((f) => f.id)).toEqual(['1']);
    expect(filterFindings(items, 'all', '/api/admin').map((f) => f.id)).toEqual(['2']);
    expect(filterFindings(items, 'high', 'BOLA').map((f) => f.id)).toEqual(['2']);
    expect(filterFindings(items, 'critical', 'BOLA')).toHaveLength(0);
  });

  it('extracts and redacts evidence snippets and numeric CVSS', () => {
    const f = makeFinding({
      cvss: 0.0,
      observation: { method: 'GET', path: '/api/admin/users?token=secret_123456', status_code: 200 },
    });
    expect(getNumericCvss(f)).toBe(0);
    const snippet = getEvidenceSnippet(f);
    expect(snippet).toContain('GET /api/admin/users');
    expect(snippet).toContain('-> 200');
  });
});

describe('FindingsTab accordion, grouping, controls, and accessibility', () => {
  it('renders findings sorted high->low, closed by default, and hides preview until opened', async () => {
    const user = userEvent.setup();
    const items = [
      makeFinding({ id: 'low-1', title: 'Low issue', severity: 'low', cvss: 3.1, description: 'Low desc' }),
      makeFinding({ id: 'crit-1', title: 'Critical issue', severity: 'critical', cvss: 9.8, description: 'Crit desc', impact: 'Crit impact', role: 'user', test_id: 'T-01', owasp_api_2023: 'API1:2023' }),
    ];

    render(<FindingsTab findings={items} isLive={false} isLoading={false} error={null} onOpen={vi.fn()} />);

    const buttons = screen.getAllByRole('button', { expanded: false });
    const rowTitles = buttons.map((b) => b.textContent ?? '');
    const critIdx = rowTitles.findIndex((t) => t.includes('Critical issue'));
    const lowIdx = rowTitles.findIndex((t) => t.includes('Low issue'));
    expect(critIdx).toBeGreaterThanOrEqual(0);
    expect(lowIdx).toBeGreaterThan(critIdx);

    expect(screen.queryByText('What we found')).not.toBeInTheDocument();
    expect(screen.queryByText('Crit desc')).not.toBeInTheDocument();

    const critBtn = screen.getByRole('button', { name: /Critical issue/i });
    await user.click(critBtn);
    expect(critBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('What we found')).toBeInTheDocument();
    expect(screen.getByText('Crit desc')).toBeInTheDocument();
    expect(screen.getByText('Why it matters')).toBeInTheDocument();
    expect(screen.getByText('Crit impact')).toBeInTheDocument();
    expect(screen.getByText('CWE-284')).toBeInTheDocument();
    expect(screen.getByText('API1:2023')).toBeInTheDocument();
    expect(screen.getByText('role: user')).toBeInTheDocument();
    expect(screen.getByText('T-01')).toBeInTheDocument();

    await user.click(critBtn);
    expect(critBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Crit desc')).not.toBeInTheDocument();
  });

  it('groups duplicate titles in severity sort with N endpoints badge and opens child rows', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const items = [
      makeFinding({ id: 'g1', title: 'Admin endpoint accessible to a low-privilege role', severity: 'high', endpoint: '/api/admin/audit-logs', cvss: 8.0, impact: null }),
      makeFinding({ id: 'g2', title: 'Admin endpoint accessible to a low-privilege role', severity: 'high', endpoint: '/api/admin/users', cvss: 7.5, impact: null }),
    ];

    render(<FindingsTab findings={items} isLive={false} isLoading={false} error={null} onOpen={onOpen} />);

    const groupBtn = screen.getByRole('button', { name: /Admin endpoint accessible to a low-privilege role.*2 endpoints/i });
    expect(groupBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('/api/admin/audit-logs')).not.toBeInTheDocument();

    await user.click(groupBtn);
    expect(groupBtn).toHaveAttribute('aria-expanded', 'true');
    const child1 = screen.getByRole('button', { name: /\/api\/admin\/audit-logs/i });
    const child2 = screen.getByRole('button', { name: /\/api\/admin\/users/i });
    expect(child1).toHaveAttribute('aria-expanded', 'false');
    expect(child2).toHaveAttribute('aria-expanded', 'false');

    await user.click(child2);
    expect(child2).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByText('Why it matters')).not.toBeInTheDocument();
    expect(screen.queryByText(/undefined/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /View full details/i }));
    expect(onOpen).toHaveBeenCalledWith(items[1]);
  });

  it('supports search, sort select, expand/collapse all, empty filter state, and keyboard toggle', async () => {
    const user = userEvent.setup();
    const items = [
      makeFinding({ id: '1', title: 'SQL Injection', severity: 'critical', endpoint: '/api/orders', cwe_id: 'CWE-89', cvss: 9.8, created_at: '2026-12-20T10:00:00Z' }),
      makeFinding({ id: '2', title: 'BOLA on users', severity: 'high', endpoint: '/api/admin/users', cwe_id: 'CWE-639', cvss: 7.5, created_at: '2026-12-22T10:00:00Z' }),
    ];

    render(<FindingsTab findings={items} isLive={false} isLoading={false} error={null} onOpen={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /Expand all/i }));
    expect(screen.getByRole('button', { name: /Collapse all/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /View full details/i })).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: /Collapse all/i }));
    expect(screen.queryByRole('button', { name: /View full details/i })).not.toBeInTheDocument();

    const firstRow = screen.getByRole('button', { name: /SQL Injection/i });
    firstRow.focus();
    await user.keyboard('{Enter}');
    expect(firstRow).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard(' ');
    expect(firstRow).toHaveAttribute('aria-expanded', 'false');

    await user.selectOptions(screen.getByRole('combobox', { name: /Sort findings/i }), 'newest');
    const searchBox = screen.getByRole('searchbox', { name: /Search findings/i });
    await user.type(searchBox, 'CWE-639');
    expect(screen.getByText('BOLA on users')).toBeInTheDocument();
    expect(screen.queryByText('SQL Injection')).not.toBeInTheDocument();

    await user.clear(searchBox);
    await user.type(searchBox, 'nonexistent-query');
    expect(screen.getByText('No matching findings')).toBeInTheDocument();
    expect(screen.getByText(/No findings match the current severity filter or search query/i)).toBeInTheDocument();
  });

  it('redacts sensitive tokens in evidence snippet and copies single finding', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const item = makeFinding({
      id: 'sec-1',
      title: 'Token leak',
      severity: 'high',
      observation: { method: 'GET', path: '/api/me?api_key=sk_live_1234567890abcdef', status_code: 200 },
    });

    render(<FindingsTab findings={[item]} isLive={false} isLoading={false} error={null} onOpen={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Token leak/i }));
    const codeEl = screen.getByText(/-> 200/);
    expect(codeEl.textContent).not.toContain('sk_live_1234567890abcdef');

    const copyBtn = screen.getByRole('button', { name: /^Copy$/i });
    await user.click(copyBtn);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(within(copyBtn.parentElement!).getByRole('button', { name: /Copied/i })).toBeInTheDocument();
  });
});
