import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { setReducedMotion } from './setup';
import { makeFinding, makeRun, TARGETS } from './fixtures';

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }));
const service = vi.hoisted(() => ({ cancelRun: vi.fn(), deleteRun: vi.fn(), launchRun: vi.fn(), retestFinding: vi.fn() }));
vi.mock('@/contexts/toast-context', () => ({ useToast: () => toast }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: service }));

import { RunBanner } from '@/features/ai-pentest/components/run/RunBanner';
import { OverviewTab } from '@/features/ai-pentest/components/run/OverviewTab';
import { FindingsTab } from '@/features/ai-pentest/components/run/FindingsTab';
import { SurfaceTab } from '@/features/ai-pentest/components/run/SurfaceTab';
import { ActivityTab } from '@/features/ai-pentest/components/run/ActivityTab';
import { ExportMenu } from '@/features/ai-pentest/components/run/ExportMenu';
import { SlidingTabs } from '@/features/ai-pentest/components/ui/SlidingTabs';
import { GradeRing } from '@/features/ai-pentest/components/ui/GradeRing';
import { ProgressBar } from '@/features/ai-pentest/components/ui/ProgressBar';
import { Stepper } from '@/features/ai-pentest/components/ui/Stepper';
import { RunList } from '@/features/ai-pentest/components/RunList';
import { TargetsCard } from '@/features/ai-pentest/components/TargetsCard';
import { StopRunModal, DeleteRunModal } from '@/features/ai-pentest/components/RunConfirmModals';
import { useAIPentestActions } from '@/features/ai-pentest/hooks/use-ai-pentest-actions';
import { useAIPentestData } from '@/features/ai-pentest/hooks/use-ai-pentest-data';
import { LiveRunCard } from '@/features/ai-pentest/components/LiveRunCard';

const NOW = Date.parse('2026-01-01T12:00:00Z');

beforeEach(() => {
  setReducedMotion(true);
  vi.clearAllMocks();
});

describe('run banners and the grade rule', () => {
  it('FAILED shows the real error message, partial results and no grade', () => {
    render(<RunBanner run={makeRun({ status: 'FAILED', error_message: 'Target did not respond: connection timed out.' })} partialCount={2} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Target did not respond: connection timed out.');
    expect(screen.getByRole('alert')).toHaveTextContent('2 partial results');
    expect(screen.getByRole('alert')).toHaveTextContent('No security grade');
  });

  it('CANCELLED shows a neutral "Stopped by you" note', () => {
    render(<RunBanner run={makeRun({ status: 'CANCELLED' })} partialCount={0} />);
    expect(screen.getByRole('status')).toHaveTextContent('Stopped by you');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders nothing for active and completed runs', () => {
    const { container, rerender } = render(<RunBanner run={makeRun()} partialCount={0} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<RunBanner run={makeRun({ status: 'COMPLETED' })} partialCount={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  const tabProps = { host: 'api.example.com', findings: [], onOpenFinding: vi.fn(), onShowAll: vi.fn(), onExport: vi.fn() };

  it.each(['FAILED', 'CANCELLED', 'ATTACK_PLANNING', 'PENDING'] as const)('Overview shows no grade or report for a %s run', (status) => {
    render(<OverviewTab run={makeRun({ status })} grade={null} {...tabProps} />);
    expect(screen.queryByRole('img', { name: /grade/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Report' })).not.toBeInTheDocument();
  });

  it('Overview shows the grade ring and export shortcuts for a COMPLETED run', async () => {
    const onExport = vi.fn();
    render(<OverviewTab run={makeRun({ status: 'COMPLETED' })} grade="C" {...tabProps} onExport={onExport} />);
    expect(screen.getByRole('img', { name: 'Grade C' })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'SARIF' }));
    expect(onExport).toHaveBeenCalledWith('sarif');
  });

  it('Overview lists only real run settings', () => {
    render(<OverviewTab run={makeRun({ options: { mode: 'read_only', max_iterations: 40 } })} grade={null} {...tabProps} />);
    expect(screen.getByText('Thoroughness')).toBeInTheDocument();
    expect(screen.queryByText('Tests')).not.toBeInTheDocument();
    expect(screen.getByText('Entire host')).toBeInTheDocument();
  });

  it('GradeRing is drawn immediately under reduced motion', () => {
    render(<GradeRing grade="A" />);
    const ring = document.querySelector('circle.aip-ring');
    expect(ring?.getAttribute('stroke-dasharray')).toMatch(/^2[0-9.]+ /);
  });
});

describe('findings', () => {
  const findings = [
    makeFinding({ id: 'f1', title: 'BOLA on projects', severity: 'high' }),
    makeFinding({ id: 'f2', title: 'Missing HSTS', severity: 'medium', endpoint: '/', method: 'GET' }),
  ];

  it('opens the existing finding modal handler when a row is activated', async () => {
    const onOpen = vi.fn();
    render(<FindingsTab findings={findings} isLive={false} isLoading={false} error={null} onOpen={onOpen} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /BOLA on projects/ }));
    expect(onOpen).toHaveBeenCalledWith(findings[0]);
  });

  it('filters by severity', async () => {
    render(<FindingsTab findings={findings} isLive={false} isLoading={false} error={null} onOpen={vi.fn()} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /^Medium/ }));
    expect(screen.queryByText('BOLA on projects')).not.toBeInTheDocument();
    expect(screen.getByText('Missing HSTS')).toBeInTheDocument();
  });

  it('renders titles and endpoints as plain text, never HTML', () => {
    const evil = makeFinding({ id: 'x', title: '<img src=x onerror=alert(1)>', endpoint: '/<script>alert(1)</script>' });
    const { container } = render(<FindingsTab findings={[evil]} isLive={false} isLoading={false} error={null} onOpen={vi.fn()} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
  });

  it('has honest empty states for live and finished runs', () => {
    const { rerender } = render(<FindingsTab findings={[]} isLive isLoading={false} error={null} onOpen={vi.fn()} />);
    expect(screen.getByText('Nothing confirmed yet')).toBeInTheDocument();
    rerender(<FindingsTab findings={[]} isLive={false} isLoading={false} error={null} onOpen={vi.fn()} />);
    expect(screen.getByText('No findings')).toBeInTheDocument();
    expect(screen.getByText(/does not prove the target is free of issues/)).toBeInTheDocument();
    expect(screen.queryByText(/secure/i)).not.toBeInTheDocument();
  });

  it('pages long lists instead of rendering everything', async () => {
    const many = Array.from({ length: 120 }, (_, i) => makeFinding({ id: `f${i}`, title: `Finding ${i}` }));
    render(<FindingsTab findings={many} isLive={false} isLoading={false} error={null} onOpen={vi.fn()} />);
    expect(screen.getAllByRole('button', { name: /^Open high finding/ })).toHaveLength(50);
    await userEvent.setup().click(screen.getByRole('button', { name: /show more/i }));
    expect(screen.getAllByRole('button', { name: /^Open high finding/ })).toHaveLength(100);
  });
});

describe('attack surface and activity', () => {
  it('filters endpoints client-side', async () => {
    const endpoints = {
      a: { key: 'a', method: 'GET', path: '/api/users', path_params: [], query_params: {}, response_status_codes: [], raw_sample_urls: [], discovered_roles: [], category: 'x', sensitivity_score: 0, requires_auth: false },
      b: { key: 'b', method: 'POST', path: '/api/login', path_params: [], query_params: {}, response_status_codes: [], raw_sample_urls: [], discovered_roles: [], category: 'x', sensitivity_score: 0, requires_auth: false },
    };
    render(<SurfaceTab run={makeRun({ surface_map: { target_id: 't1', base_url: '', endpoints } })} />);
    await userEvent.setup().type(screen.getByRole('searchbox', { name: 'Filter endpoints' }), 'login');
    expect(screen.getByText('/api/login')).toBeInTheDocument();
    expect(screen.queryByText('/api/users')).not.toBeInTheDocument();
  });

  it('shows an empty state without endpoints', () => {
    render(<SurfaceTab run={makeRun()} />);
    expect(screen.getByText('No endpoints yet')).toBeInTheDocument();
  });

  it('activity is an aria-live log that appends and renders text only', () => {
    const log = (id: string, message: string) => ({ id, agent_run_id: 'r', timestamp: '2026-01-01T10:00:00Z', phase: 'p', log_type: 'thought' as const, message });
    const { rerender } = render(<ActivityTab logs={[log('1', 'first')]} isLive />);
    const region = screen.getByRole('log', { name: 'Agent activity' });
    expect(region).toHaveAttribute('aria-live', 'polite');
    rerender(<ActivityTab logs={[log('1', 'first'), log('2', '<b>second</b>')]} isLive />);
    expect(screen.getByText('<b>second</b>')).toBeInTheDocument();
    expect(region.querySelector('b')).toBeNull();
  });
});

describe('tabs, menu and progress semantics', () => {
  function Tabs() {
    const [active, setActive] = useState<'a' | 'b' | 'c'>('a');
    return <SlidingTabs ariaLabel="Views" idPrefix="t" active={active} onChange={setActive} tabs={[{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }, { key: 'c', label: 'C', count: 3 }]} />;
  }

  it('supports arrow, Home and End keys with roving tabindex', async () => {
    const user = userEvent.setup();
    render(<Tabs />);
    const [a, b, c] = screen.getAllByRole('tab');
    a.focus();
    await user.keyboard('{ArrowRight}');
    expect(b).toHaveAttribute('aria-selected', 'true');
    expect(b).toHaveAttribute('tabindex', '0');
    expect(a).toHaveAttribute('tabindex', '-1');
    await user.keyboard('{End}');
    expect(c).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(a).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(c).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Home}');
    expect(a).toHaveAttribute('aria-selected', 'true');
  });

  it('hides Delete from the export menu while a run is active and closes on Escape', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ExportMenu onExport={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /export/i }));
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Markdown', 'JSON', 'SARIF 2.1.0', 'PDF (print)']);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export/i })).toHaveFocus();
    rerender(<ExportMenu onExport={vi.fn()} onDelete={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /export/i }));
    expect(screen.getByRole('menuitem', { name: /delete run/i })).toBeInTheDocument();
  });

  it('exposes progress values and a stopped step for failed runs', () => {
    render(<><ProgressBar value={140} tone="failed" label="Run progress" /><Stepper status="FAILED" progressPercent={25} /></>);
    const bar = screen.getByRole('progressbar', { name: 'Run progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByText('(stopped here)')).toBeInTheDocument();
  });
});

describe('lists and cards', () => {
  const targets = [{ id: 't1', host: 'api.example.com' }];

  it('rows link to the run and show honest findings text per status', () => {
    const runs = [
      makeRun({ id: 'arun_aaaaaaaaaaaaaaaa', status: 'COMPLETED', progress_percent: 100, findings_count: 0, completed_at: '2026-01-01T10:05:00Z' }),
      makeRun({ id: 'arun_bbbbbbbbbbbbbbbb', status: 'FAILED', progress_percent: 25, findings_count: 0 }),
      makeRun({ id: 'arun_cccccccccccccccc', status: 'CANCELLED', progress_percent: 40, findings_count: 3 }),
    ];
    render(<RunList runs={runs} targets={targets} now={NOW} emptyTitle="None" emptyHint="hint" />);
    expect(screen.getByRole('link', { name: /Open run aaaaaaaa on api.example.com/ })).toHaveAttribute('href', '/dashboard/ai-pentest/arun_aaaaaaaaaaaaaaaa');
    expect(screen.getByText('None found')).toBeInTheDocument();
    expect(screen.getByText('Stopped at Mapping surface · 25%')).toBeInTheDocument();
    expect(screen.getByText('partial')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('shows the empty state', () => {
    render(<RunList runs={[]} targets={targets} now={NOW} emptyTitle="No assessments match" emptyHint="Try a different search." />);
    expect(screen.getByText('No assessments match')).toBeInTheDocument();
  });

  it('Targets card links unverified targets to Verify, offers Run for verified, and notes truncation', async () => {
    const onRun = vi.fn();
    render(<TargetsCard targets={TARGETS} runs={[]} liveRun={null} mayBeTruncated now={NOW} onRun={onRun} />);
    expect(screen.getByRole('link', { name: 'Verify' })).toHaveAttribute('href', '/dashboard/targets/t2');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Run assessment on api.example.com' }));
    expect(onRun).toHaveBeenCalledWith('t1');
    expect(screen.getByText(/Some targets may not be listed/)).toBeInTheDocument();
  });

  it('live card shows the latest agent line as text and Stop calls back', async () => {
    const onStop = vi.fn();
    const log = { id: 'l1', agent_run_id: 'r', timestamp: '2026-01-01T10:00:00Z', phase: 'p', log_type: 'observation' as const, message: 'HTTP 401 <b>x</b>' };
    render(<LiveRunCard run={makeRun()} host="api.example.com" latestLog={log} now={NOW} onStop={onStop} />);
    expect(screen.getByRole('status', { name: 'Latest agent activity' })).toHaveTextContent('HTTP 401 <b>x</b>');
    await userEvent.setup().click(screen.getByRole('button', { name: /stop/i }));
    expect(onStop).toHaveBeenCalled();
  });
});

describe('Stop and Delete confirmations', () => {
  it('Stop lists the consequences and confirms', async () => {
    const onConfirm = vi.fn();
    render(<StopRunModal open loading={false} onConfirm={onConfirm} onCancel={vi.fn()} />);
    expect(screen.getByText('Findings found so far are kept.')).toBeInTheDocument();
    expect(screen.getByText('The run cannot be resumed. You can start a new one.')).toBeInTheDocument();
    expect(screen.getByText('No security grade is given for an incomplete run.')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: /stop assessment/i }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it('Delete lists the consequences and can be cancelled', async () => {
    const onCancel = vi.fn();
    render(<DeleteRunModal open loading={false} runLabel="Run #92f3b1c0" onConfirm={vi.fn()} onCancel={onCancel} />);
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(onCancel).toHaveBeenCalled();
  });
});

describe('actions surface errors instead of failing silently', () => {
  function setup() {
    const setActive = vi.fn();
    const setRuns = vi.fn();
    return renderHook(() => useAIPentestActions({ setActiveRun: setActive, setRecentRuns: setRuns }));
  }

  it('delete answered with 409 shows a clear toast and reports failure', async () => {
    service.deleteRun.mockRejectedValue({ error: { status_code: 409, detail: 'Assessment is active' } });
    const { result } = setup();
    let ok = true;
    await act(async () => { ok = await result.current.remove('arun_92f3b1c07d4e5a68'); });
    expect(ok).toBe(false);
    expect(toast.error).toHaveBeenCalledWith('Could not delete the run', 'This assessment is still running. Stop it first, then delete it.');
  });

  it('delete success removes the run and says so', async () => {
    service.deleteRun.mockResolvedValue(undefined);
    const { result } = setup();
    let ok = false;
    await act(async () => { ok = await result.current.remove('arun_92f3b1c07d4e5a68'); });
    expect(ok).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('Run deleted');
  });

  it('stop failure and launch failure surface a toast', async () => {
    service.cancelRun.mockRejectedValue(new Error('network'));
    service.launchRun.mockRejectedValue(new Error('network'));
    const { result } = setup();
    await act(async () => { expect(await result.current.cancel('arun_92f3b1c07d4e5a68')).toBe(false); });
    await act(async () => { expect(await result.current.launch({ target_id: 't1' })).toBeNull(); });
    expect(toast.error).toHaveBeenCalledTimes(2);
  });
});

describe('data hook never sends an invalid run id to the API', () => {
  it('an id that is not arun_<16 hex> resolves to not_found without any request', async () => {
    const { result } = renderHook(() => useAIPentestData({ initialRunId: '../../etc/passwd', lockedTarget: TARGETS[0] }));
    await act(async () => { await Promise.resolve(); });
    expect(result.current.runError).toBe('not_found');
    expect(result.current.activeRun).toBeNull();
  });
});
