import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setReducedMotion } from './setup';
import { makeRun, TARGETS } from './fixtures';

const nav = vi.hoisted(() => ({ search: '' }));
const ws = vi.hoisted(() => ({ value: {} as Record<string, unknown>, startAssessment: vi.fn(), reload: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/dashboard/ai-pentest',
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/features/ai-pentest/hooks/use-assessment-workspace', () => ({ useAssessmentWorkspace: () => ws.value }));
vi.mock('@/features/ai-pentest/components/WorkspaceOverlays', () => ({ WorkspaceOverlays: () => <div data-testid="overlays" /> }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: { getFindings: vi.fn().mockResolvedValue([]) } }));

import { AiPentestModule } from '@/features/ai-pentest/components/AiPentestModule';

const RUNS = [
  makeRun({ id: 'arun_aaaaaaaaaaaaaaaa', status: 'COMPLETED', findings_count: 0, progress_percent: 100, completed_at: '2026-01-01T10:10:00Z' }),
  makeRun({ id: 'arun_bbbbbbbbbbbbbbbb', status: 'FAILED', findings_count: 0, progress_percent: 25 }),
];

function setWorkspace(over: Record<string, unknown> = {}) {
  ws.value = {
    recentRuns: RUNS, targets: TARGETS, isRunsLoading: false, loadError: null, now: Date.parse('2026-01-01T12:00:00Z'),
    startAssessment: ws.startAssessment, reload: ws.reload, ...over,
  };
}

const renderModule = () => render(<QueryClientProvider client={new QueryClient()}><AiPentestModule /></QueryClientProvider>);
const scrollIntoView = vi.fn();

beforeEach(() => {
  setReducedMotion(true);
  vi.clearAllMocks();
  nav.search = '';
  Element.prototype.scrollIntoView = scrollIntoView;
  setWorkspace();
});

describe('AI Pentest hub page', () => {
  it('is one page: header, overview and list, with no tabs and no safety pills', () => {
    const { container } = renderModule();
    expect(screen.getByRole('heading', { level: 1, name: /AI Pentest/ })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Assessment overview' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'All assessments' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Read-only by default|Verified targets only|Destructive requests blocked|Latest result/);
    expect(within(screen.getByRole('region', { name: 'Assessment overview' })).getByLabelText('2 assessments', { selector: 'span' })).toBeInTheDocument();
  });

  it('?tab=assessments scrolls to the list, ?tab=overview and no tab stay at the top', () => {
    nav.search = '?tab=assessments';
    renderModule();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' });
    expect(screen.getByRole('region', { name: 'All assessments' })).toBeInTheDocument();
  });

  it.each(['?tab=overview', ''])('does not scroll for "%s"', (search) => {
    nav.search = search;
    renderModule();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(screen.getByRole('region', { name: 'Assessment overview' })).toBeInTheDocument();
  });

  it('scrolls smoothly when motion is allowed', () => {
    setReducedMotion(false);
    nav.search = '?tab=assessments';
    renderModule();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' });
  });

  it('waits for the runs before scrolling to the list', () => {
    nav.search = '?tab=assessments';
    setWorkspace({ recentRuns: [], isRunsLoading: true });
    renderModule();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('shows Targets-style skeleton rows while the first load runs, with no count badge', () => {
    setWorkspace({ recentRuns: [], isRunsLoading: true });
    const { container } = renderModule();
    expect(screen.getByLabelText('Loading assessments')).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelectorAll('.ptk-skeleton').length).toBeGreaterThanOrEqual(5);
    expect(screen.queryByRole('region', { name: 'All assessments' })).not.toBeInTheDocument();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('keeps the runs on screen during a refresh and spins the refresh button', () => {
    setWorkspace({ isRunsLoading: true });
    renderModule();
    expect(screen.queryByLabelText('Loading assessments')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh assessments' })).toBeDisabled();
  });

  it('shows the empty state when there are no runs, and New assessment opens the page', async () => {
    setWorkspace({ recentRuns: [] });
    renderModule();
    expect(screen.getByRole('heading', { name: 'No assessments yet' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'All assessments' })).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getAllByRole('button', { name: 'New assessment' })[0]);
    expect(ws.startAssessment).toHaveBeenCalled();
  });

  it('shows a load error with Retry instead of a false empty state', async () => {
    setWorkspace({ recentRuns: [], loadError: 'Failed to load assessments.' });
    renderModule();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load assessments.');
    expect(screen.queryByRole('heading', { name: 'No assessments yet' })).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));
    expect(ws.reload).toHaveBeenCalled();
  });

  it('clicking a status in the overview filters the list below', async () => {
    renderModule();
    await userEvent.setup().click(screen.getByRole('button', { name: /^Failed/ }));
    expect(screen.getByText(/Showing/).textContent).toBe('Showing 0 of 1 domain'); // the domain's latest run is Completed
    expect(screen.getByRole('combobox', { name: 'Filter by status' })).toHaveValue('failed');
  });

  it('refresh reloads the data', async () => {
    renderModule();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh assessments' }));
    expect(ws.reload).toHaveBeenCalled();
  });

  it('Start in the quick-start row opens the New assessment page with that target', async () => {
    const user = userEvent.setup();
    renderModule();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Verified target to assess' }), 't1');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(ws.startAssessment).toHaveBeenCalledWith('t1');
  });
});
