import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';

const service = vi.hoisted(() => ({ getFindings: vi.fn() }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: service }));

import { RunStatusBadge } from '@/features/ai-pentest/components/ui/RunStatusBadge';
import { RunCards, RunRows } from '@/features/ai-pentest/components/RunList';
import { AssessmentOverview } from '@/features/ai-pentest/components/AssessmentOverview';
import { QuickStartBar } from '@/features/ai-pentest/components/QuickStartBar';
import { AssessmentInventory } from '@/features/ai-pentest/components/AssessmentInventory';
import { NewAssessmentButton } from '@/features/ai-pentest/components/NewAssessmentButton';
import { EmptyFirstRun } from '@/features/ai-pentest/components/EmptyFirstRun';
import { NO_RUN_FILTERS, type RunFilters } from '@/features/ai-pentest/utils/run-display';
import { useState } from 'react';

const NOW = Date.parse('2026-01-01T12:00:00Z');
const TARGETS = [
  { id: 't1', host: 'api.example.com', is_verified: true },
  { id: 't2', host: 'shop.example.com', is_verified: true },
  { id: 't3', host: 'old.example.com', is_verified: false },
];

const COMPLETED = makeRun({ id: 'arun_aaaaaaaaaaaaaaaa', status: 'COMPLETED', progress_percent: 100, findings_count: 3, started_at: '2025-12-27T10:00:00', completed_at: '2025-12-27T10:12:40Z' });
const CLEAN = makeRun({ id: 'arun_bbbbbbbbbbbbbbbb', status: 'COMPLETED', progress_percent: 100, findings_count: 0, target_id: 't2', started_at: '2025-12-31T10:00:00', completed_at: '2025-12-31T10:05:00' });
const FAILED = makeRun({ id: 'arun_cccccccccccccccc', status: 'FAILED', progress_percent: 25, findings_count: 0, target_id: 't2', started_at: '2025-12-30T10:00:00', completed_at: null });
const CANCELLED = makeRun({ id: 'arun_dddddddddddddddd', status: 'CANCELLED', progress_percent: 60, findings_count: 2, started_at: '2025-12-29T10:00:00', completed_at: '2025-12-29T10:03:00' });
const RUNNING = makeRun({ id: 'arun_eeeeeeeeeeeeeeee', status: 'ATTACK_PLANNING', progress_percent: 54, current_phase: 'Executing Mutations', findings_count: 0, started_at: '2026-01-01T11:50:00', completed_at: null });
const ALL = [COMPLETED, CLEAN, FAILED, CANCELLED, RUNNING];

// This test environment has no usable localStorage, so each test installs an in-memory one.
function installStorage(overrides: Partial<Storage> = {}) {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
    ...overrides,
  };
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
  return storage;
}

function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  setReducedMotion(true);
  installStorage();
  vi.clearAllMocks();
  service.getFindings.mockImplementation(async (id: string) =>
    id === COMPLETED.id ? [{ severity: 'high' }, { severity: 'high' }, { severity: 'low' }] : [{ severity: 'critical' }, { severity: 'medium' }]);
});

describe('status badge', () => {
  it.each([
    ['COMPLETED', 'Completed', 'completed'], ['FAILED', 'Failed', 'failed'], ['CANCELLED', 'Cancelled', 'cancelled'],
    ['PENDING', 'Queued', 'pending'], ['SURFACE_MAPPING', 'Mapping surface', 'running'], ['ATTACK_PLANNING', 'Testing', 'running'],
  ])('%s renders the "%s" label next to a decorative %s icon, with no pill, border or fill', (status, label, kind) => {
    const { container } = render(<RunStatusBadge status={status} />);
    const badge = screen.getByText(label).parentElement as HTMLElement;
    expect(badge).toHaveClass('ptk-status');
    expect(badge).toHaveAttribute('data-kind', kind);
    expect(badge.className).not.toMatch(/rounded|border|bg-|px-|py-/);
    expect(badge.getAttribute('style')).toBeNull();
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '16');
    expect(svg).toHaveAttribute('stroke-width', '2');
  });

  it('swaps the icon when the status changes and flags the change for the entrance transition', () => {
    const { container, rerender } = render(<RunStatusBadge status="SURFACE_MAPPING" />);
    expect(container.querySelector('.ptk-status')).not.toHaveAttribute('data-changed');
    rerender(<RunStatusBadge status="COMPLETED" />);
    expect(container.querySelector('.ptk-status')).toHaveAttribute('data-kind', 'completed');
    expect(container.querySelector('.ptk-status')).toHaveAttribute('data-changed');
  });

  it('styles the four statuses exactly, spins running in 1.1s linear, and honours reduced motion', () => {
    const css = readFileSync('src/components/ui/status/status-badge.css', 'utf8');
    expect(css).not.toMatch(/--ptk-status-\w+:\s*#/);
    for (const token of ['--status-done', '--status-failed', '--accent-primary', '--status-cancelled']) expect(css).toContain(`var(${token})`);
    expect(css).toMatch(/ptk-status-spin 1\.1s linear infinite/);
    expect(css).toMatch(/gap: 8px/);
    expect(css).toMatch(/translateX\(2px\)/);
    expect(css).toMatch(/cubic-bezier\(\.2, \.8, \.2, 1\)/);
    const reduced = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(/\.ptk-status[^}]*animation: none !important/);
    expect(reduced).toMatch(/\.ptk-status:hover[^{]*\{ transform: none/);
    expect(reduced).toMatch(/\.ptk-status-row:hover \.ptk-status-ico/);
  });
});

describe('run rows', () => {
  const rows = () => renderWithQuery(<RunRows runs={ALL} targets={TARGETS} now={NOW} stagger={false} />);

  it('is one keyboard-reachable link per run, without the id or "Read-only" on screen', () => {
    const { container } = rows();
    const link = screen.getByRole('link', { name: 'Open assessment on api.example.com, Completed' });
    expect(link).toHaveAttribute('href', '/dashboard/ai-pentest/arun_aaaaaaaaaaaaaaaa');
    expect(link).toHaveAttribute('title', 'Run #aaaaaaaa');
    expect(container.textContent).not.toMatch(/#aaaaaaaa|Read-only/);
    expect(screen.getAllByRole('link')).toHaveLength(ALL.length);
  });

  it('shows relative start with the full local date-time on hover', () => {
    rows();
    const started = screen.getByText('5d ago');
    expect(started).toHaveAttribute('title', expect.stringMatching(/2025/));
  });

  it('shows duration only for finished runs, computed from UTC timestamps', () => {
    rows();
    expect(screen.getByText('12m 40s')).toBeInTheDocument();
    expect(screen.getByText('5m 0s')).toBeInTheDocument();
    expect(screen.queryByText(/5h 30m/)).not.toBeInTheDocument();
    const failedRow = screen.getByRole('link', { name: /shop.example.com, Failed/ });
    expect(failedRow.querySelector('.font-mono.tabular-nums')?.textContent).toBe('');
  });

  it('draws a progress bar only for running runs and no "Completed · 100%" text', () => {
    const { container } = rows();
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    expect(screen.getByText('Executing Mutations · 54%')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Completed · 100%/);
  });

  it('says where stopped runs stopped and "No findings" in muted text for clean ones', () => {
    rows();
    expect(screen.getByText('Stopped at Mapping surface')).toBeInTheDocument();
    expect(screen.getByText('Stopped at Testing')).toBeInTheDocument();
    expect(screen.getByText('No findings')).toHaveClass('text-[var(--text-muted)]');
  });

  it('shows the findings count with a severity bar loaded from the findings endpoint', async () => {
    rows();
    expect(screen.getByText('3 findings')).toBeInTheDocument();
    const bar = await screen.findByRole('img', { name: 'critical 0, high 2, medium 0, low 1' });
    expect(bar.children).toHaveLength(2);
    expect(service.getFindings).toHaveBeenCalledTimes(2);
    expect(service.getFindings).not.toHaveBeenCalledWith(CLEAN.id);
    expect(service.getFindings).not.toHaveBeenCalledWith(RUNNING.id);
  });

  it('keeps the count and omits the bar when the breakdown cannot be loaded', async () => {
    service.getFindings.mockRejectedValue(new Error('boom'));
    rows();
    await waitFor(() => expect(service.getFindings).toHaveBeenCalled());
    expect(await screen.findByText('3 findings')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /critical/ })).not.toBeInTheDocument();
  });
});

describe('run cards', () => {
  it('mirror a Targets card: host, badge, started, findings and an Open button, as one link', () => {
    renderWithQuery(<RunCards runs={[COMPLETED]} targets={TARGETS} now={NOW} stagger={false} />);
    const card = screen.getByRole('link', { name: 'Open assessment on api.example.com, Completed' });
    expect(within(card).getByText('api.example.com')).toHaveClass('font-mono');
    expect(within(card).getByText('Completed')).toBeInTheDocument();
    expect(within(card).getByText('5d ago')).toBeInTheDocument();
    expect(within(card).getByText('3 findings')).toBeInTheDocument();
    expect(within(card).getByText('Open')).toBeInTheDocument();
  });

  it('staggers at most ten items by 35ms and none after the first interaction', () => {
    const many = Array.from({ length: 14 }, (_, i) => makeRun({ id: `arun_${String(i).padStart(16, '0')}`, status: 'COMPLETED', findings_count: 0, completed_at: '2026-01-01T10:05:00Z' }));
    const { rerender, container } = renderWithQuery(<RunCards runs={many} targets={TARGETS} now={NOW} stagger />);
    const delays = [...container.querySelectorAll('a')].map((a) => (a as HTMLElement).style.getPropertyValue('--ptk-delay'));
    expect(delays[0]).toBe('0ms');
    expect(delays[1]).toBe('35ms');
    expect(delays[10]).toBe('350ms');
    expect(delays[13]).toBe('350ms');
    rerender(<QueryClientProvider client={new QueryClient()}><RunCards runs={many} targets={TARGETS} now={NOW} stagger={false} /></QueryClientProvider>);
    expect([...container.querySelectorAll('a')].some((a) => a.classList.contains('ptk-rise'))).toBe(false);
  });
});

describe('assessment overview', () => {
  const overview = (activeStatus: RunFilters['status'] = 'all', onSelectStatus = vi.fn(), runs = ALL) =>
    renderWithQuery(<AssessmentOverview runs={runs} targets={TARGETS} now={NOW} activeStatus={activeStatus} onSelectStatus={onSelectStatus} />);

  it('lists the four statuses with counts and has no grade anywhere', () => {
    overview();
    const group = screen.getByRole('group', { name: 'Assessments by status' });
    expect(within(group).getByRole('button', { name: /Completed\s*2/ })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: /Failed\s*1/ })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: /Running\s*1/ })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: /Cancelled\s*1/ })).toBeInTheDocument();
    expect(screen.queryByText(/grade/i)).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: '5 assessments' })).toBeInTheDocument();
  });

  it('selecting a status filters, and selecting it again clears', async () => {
    const onSelect = vi.fn();
    const { rerender } = overview('all', onSelect);
    await userEvent.setup().click(screen.getByRole('button', { name: /Failed/ }));
    expect(onSelect).toHaveBeenLastCalledWith('failed');
    rerender(<QueryClientProvider client={new QueryClient()}><AssessmentOverview runs={ALL} targets={TARGETS} now={NOW} activeStatus="failed" onSelectStatus={onSelect} /></QueryClientProvider>);
    expect(screen.getByRole('button', { name: /Failed/ })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.setup().click(screen.getByRole('button', { name: /Failed/ }));
    expect(onSelect).toHaveBeenLastCalledWith('all');
  });

  it('sums findings from completed runs only and shows the severity mix once it is known', async () => {
    overview();
    expect(screen.getByText('from completed runs')).toBeInTheDocument();
    expect(screen.getByText('Loading breakdown…')).toBeInTheDocument();
    const bar = await screen.findByRole('img', { name: 'Findings by severity' });
    expect(bar.children).toHaveLength(2);
    const region = within(screen.getByRole('region', { name: 'Assessment overview' }));
    expect(region.getByText('High')).toBeInTheDocument();
    expect(region.getByText('Low')).toBeInTheDocument();
    expect(region.queryByText('Critical')).not.toBeInTheDocument();
  });

  it('needs attention shows at most three finished runs, newest first, each linking to its run', () => {
    overview();
    const region = screen.getByRole('region', { name: 'Assessment overview' });
    const links = within(region).getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/dashboard/ai-pentest/arun_cccccccccccccccc',
      '/dashboard/ai-pentest/arun_dddddddddddddddd',
      '/dashboard/ai-pentest/arun_aaaaaaaaaaaaaaaa',
    ]);
    expect(within(region).getByText(/Stopped at Mapping surface/)).toBeInTheDocument();
  });

  it('says so when nothing needs attention', () => {
    overview('all', vi.fn(), [CLEAN]);
    expect(screen.getByText(/Nothing needs attention/)).toBeInTheDocument();
  });

  it('shows the final count immediately for reduced-motion users and counts up otherwise', () => {
    const { unmount } = overview();
    expect(screen.getByRole('img', { name: '5 assessments' })).toHaveTextContent('5');
    unmount();
    setReducedMotion(false);
    overview();
    expect(screen.getByRole('img', { name: '5 assessments' })).toHaveTextContent('0');
  });
});

describe('quick start', () => {
  it('offers verified targets only and starts with the chosen target preselected', async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<QuickStartBar targets={TARGETS} onStart={onStart} />);
    const picker = screen.getByRole('combobox', { name: 'Verified target to assess' });
    expect(within(picker).getAllByRole('option').map((o) => o.textContent)).toEqual(['Quick-start: choose a verified target', 'api.example.com', 'shop.example.com']);
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toBeDisabled();
    await user.selectOptions(picker, 't2');
    await user.click(start);
    expect(onStart).toHaveBeenCalledWith('t2');
    expect(picker).toHaveValue('');
  });

  it('links to Targets when some need verification, with correct plural, and hides the note otherwise', () => {
    const { rerender } = render(<QuickStartBar targets={TARGETS} onStart={vi.fn()} />);
    expect(screen.getByText(/1 target needs verification/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Manage' })).toHaveAttribute('href', '/dashboard/targets');
    rerender(<QuickStartBar targets={[...TARGETS, { id: 't4', host: 'x.io', is_verified: false }]} onStart={vi.fn()} />);
    expect(screen.getByText(/2 targets need verification/)).toBeInTheDocument();
    rerender(<QuickStartBar targets={TARGETS.slice(0, 2)} onStart={vi.fn()} />);
    expect(screen.queryByRole('link', { name: 'Manage' })).not.toBeInTheDocument();
  });

  it('disables the picker when no target is verified', () => {
    render(<QuickStartBar targets={[TARGETS[2]]} onStart={vi.fn()} />);
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByRole('option', { name: 'No verified targets yet' })).toBeInTheDocument();
  });
});

describe('all assessments card', () => {
  function Harness({ runs = ALL, onStart = vi.fn() }: { runs?: typeof ALL; onStart?: (id: string) => void }) {
    const [filters, setFilters] = useState<RunFilters>(NO_RUN_FILTERS);
    return <AssessmentInventory runs={runs} targets={TARGETS} now={NOW} filters={filters} onFiltersChange={setFilters} refreshing={false} onRefresh={vi.fn()} onStart={onStart} />;
  }
  const setup = (props: Parameters<typeof Harness>[0] = {}) => renderWithQuery(<Harness {...props} />);

  it('shows the title, count badge and "Showing X of Y assessments"', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'All assessments' })).toBeInTheDocument();
    expect(screen.getByText(/Showing/).textContent).toBe('Showing 5 of 5 assessments');
  });

  it('searches by host only', async () => {
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByRole('textbox', { name: 'Search assessments by host' }), 'shop');
    expect(screen.getByText(/Showing/).textContent).toBe('Showing 2 of 5 assessments');
    await user.clear(screen.getByRole('textbox', { name: 'Search assessments by host' }));
    await user.type(screen.getByRole('textbox', { name: 'Search assessments by host' }), 'failed');
    expect(screen.getByText('No assessments match your filters')).toBeInTheDocument();
  });

  it('filters by status and by target, and clears everything from the empty state', async () => {
    const user = userEvent.setup();
    setup();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by status' }), 'failed');
    expect(screen.getByText(/Showing/).textContent).toBe('Showing 1 of 5 assessments');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by target' }), 't1');
    expect(screen.getByText('No assessments match your filters')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(screen.getByText(/Showing/).textContent).toBe('Showing 5 of 5 assessments');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('the target filter lists only targets that have runs', () => {
    setup();
    const options = within(screen.getByRole('combobox', { name: 'Filter by target' })).getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['All targets', 'api.example.com', 'shop.example.com']);
  });

  it('switches between list and cards, remembers the choice, and restores it on the next visit', async () => {
    const user = userEvent.setup();
    const { unmount } = setup();
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Status', { selector: 'span' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Card view' }));
    expect(screen.queryByText('Status', { selector: 'span' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Card view' })).toHaveAttribute('aria-pressed', 'true');
    expect(window.localStorage.getItem('ptk:ai-pentest:view')).toBe('grid');
    unmount();
    setup();
    expect(screen.getByRole('button', { name: 'Card view' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('survives unavailable storage', async () => {
    const blocked = () => { throw new Error('blocked'); };
    installStorage({ getItem: blocked, setItem: blocked });
    setup();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Card view' }));
    expect(screen.getByRole('button', { name: 'Card view' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('Start opens the dialog flow with the picked target', async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    setup({ onStart });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Verified target to assess' }), 't1');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(onStart).toHaveBeenCalledWith('t1');
  });

  it('crossfades the list when a filter changes (new key remounts the fade wrapper)', async () => {
    const user = userEvent.setup();
    const { container } = setup();
    const before = container.querySelector('.ptk-fade');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by status' }), 'done');
    expect(container.querySelector('.ptk-fade')).not.toBe(before);
  });
});

describe('header and empty state', () => {
  it('the New assessment button is one primary action and calls onNew', async () => {
    const onNew = vi.fn();
    render(<NewAssessmentButton onNew={onNew} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'New assessment' }));
    expect(onNew).toHaveBeenCalled();
  });

  it('first-run empty state offers New assessment', async () => {
    const onNew = vi.fn();
    render(<EmptyFirstRun onNew={onNew} />);
    expect(screen.getByRole('heading', { name: 'No assessments yet' })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'New assessment' }));
    expect(onNew).toHaveBeenCalled();
  });
});

describe('reduced motion', () => {
  const css = readFileSync('src/features/ai-pentest/ai-pentest.css', 'utf8');
  const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));

  it('turns off every animation and transition inside the module, the card lift and the chevron nudge', () => {
    expect(reduced).toMatch(/\.aip-root \*[^}]*animation: none !important/);
    expect(reduced).toMatch(/transition: none !important/);
    expect(reduced).toMatch(/\.aip-card:hover[^}]*transform: none/);
  });

  it('only animates transform, opacity and colours in the list motion', () => {
    const list = css.slice(css.indexOf('/* Run list:'), css.indexOf('/* Thoroughness slider'));
    expect(list).not.toMatch(/transition:[^;]*\b(width|height|top|left|margin|padding)\b/);
  });
});
