import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';

const nav = vi.hoisted(() => ({ search: '', replace: vi.fn() }));
const state = vi.hoisted(() => ({ run: null as unknown, tests: [] as unknown[], testsExecuted: null as number | null, grade: null as string | null }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: nav.replace, push: vi.fn() }),
  usePathname: () => '/dashboard/ai-pentest/arun_92f3b1c07d4e5a68',
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/contexts/breadcrumb-context', () => ({ useSetBreadcrumbTrail: () => undefined }));
vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));
const exporters = vi.hoisted(() => ({ exportExecutiveMarkdown: vi.fn(), exportAssessmentJson: vi.fn(), exportSarifReport: vi.fn() }));
const service = vi.hoisted(() => ({ getAuditReport: vi.fn() }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: service }));
vi.mock('@/features/ai-pentest/utils/report-exporter', () => exporters);
vi.mock('@/features/ai-pentest/hooks/use-assessment-workspace', () => ({
  useAssessmentWorkspace: () => ({
    recentRuns: [], isRunsLoading: false, loadError: null,
    activeRun: state.run, targets: [{ id: 't1', host: 'api.example.com' }], now: Date.parse('2026-01-01T12:00:00Z'),
    dbFindings: [], logs: [], latestLog: undefined, isFindingsLoading: false, findingsError: null, pollingError: null,
    lastRefreshedAt: Date.parse('2026-01-01T12:00:00Z'), runError: null, reload: vi.fn(),
    actions: { retestFinding: vi.fn(), remove: vi.fn(), isDeleting: false, isCancelling: false },
    requestStop: vi.fn(), startAssessment: vi.fn(), startAgain: vi.fn(), stopOpen: false,
  }),
}));
vi.mock('@/features/ai-pentest/hooks/use-run-insights', () => ({
  useRunInsights: () => ({ tests: state.tests, coverage: null, error: null, isLoading: false, testsExecuted: state.testsExecuted, reload: vi.fn(), retest: vi.fn() }),
  useAuditReport: () => ({ report: null, isLoading: false }),
}));
vi.mock('@/features/ai-pentest/hooks/use-run-result', () => ({ useRunResult: () => ({ result: { grade: state.grade, counts: null }, isLoading: false }) }));
vi.mock('@/features/ai-pentest/hooks/use-card-spotlight', () => ({ useCardSpotlight: () => undefined }));
vi.mock('@/features/ai-pentest/components/WorkspaceOverlays', () => ({ WorkspaceOverlays: () => null }));
vi.mock('@/features/ai-pentest/components/steering/MissionSteerModal', () => ({ MissionSteerModal: () => null }));
vi.mock('@/features/ai-pentest/components/side-questions/SideQuestionDrawer', () => ({ SideQuestionDrawer: () => null }));
vi.mock('@/features/ai-pentest/components/run/GraphPanel', () => ({ GraphPanel: () => <div>graph-panel</div> }));
vi.mock('@/features/ai-pentest/components/coverage', () => ({ CoverageLedgerView: () => <div>ledger-view</div> }));

import { RunPage } from '@/features/ai-pentest/components/RunPage';

const COMPLETED = { status: 'COMPLETED', completed_at: '2026-01-01T10:30:00Z', progress_percent: 100 } as const;
const withEndpoints = { surface_map: { target_id: 't1', base_url: 'https://api.example.com', endpoints: { a: { path: '/a', method: 'GET' } } } };

function setup(search = '', run = makeRun({ ...COMPLETED, ...withEndpoints } as never)) {
  nav.search = search;
  state.run = run;
  return render(<RunPage runId={run.id} />);
}

beforeEach(() => {
  setReducedMotion(true);
  nav.replace.mockClear();
  vi.clearAllMocks();
  service.getAuditReport.mockResolvedValue({ report_id: 'r1', overall_risk_grade: 'A', findings: [] });
  state.tests = [];
  state.testsExecuted = 4;
  state.grade = 'B';
});

describe('run page tabs', () => {
  it('has exactly five tabs, keeping every feature as a section', () => {
    setup();
    const tabs = within(screen.getByRole('tablist')).getAllByRole('tab').map((t) => t.textContent?.replace(/\d+$/, '').trim());
    expect(tabs).toEqual(['Overview', 'Findings', 'Tests', 'Attack surface', 'Activity']);
  });

  it('old ?tab=coverage opens Tests with the coverage sections', () => {
    setup('?tab=coverage');
    expect(screen.getByRole('tab', { name: /Tests/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('region', { name: 'Test executions' })).toBeInTheDocument();
    expect(screen.getByText('Coverage ledger')).toBeInTheDocument();
    expect(screen.getByText('Test coverage')).toBeInTheDocument();
  });

  it('old ?tab=graph opens Attack surface on the graph view', () => {
    setup('?tab=graph');
    expect(screen.getByRole('tab', { name: /Attack surface/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: 'Exploration graph' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('graph-panel')).toBeInTheDocument();
  });

  it('?tab=surface shows the endpoints, and the toggle switches to the graph through the URL', async () => {
    setup('?tab=surface');
    expect(screen.getByRole('region', { name: 'Attack surface' })).toBeInTheDocument();
    expect(screen.queryByText('graph-panel')).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Exploration graph' }));
    expect(nav.replace).toHaveBeenCalledWith('/dashboard/ai-pentest/arun_92f3b1c07d4e5a68?tab=surface&view=graph', { scroll: false });
  });

  it('selecting a tab writes the new tab name to the URL; Overview writes none', async () => {
    setup('?tab=tests');
    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: /Activity/ }));
    expect(nav.replace).toHaveBeenLastCalledWith('/dashboard/ai-pentest/arun_92f3b1c07d4e5a68?tab=activity', { scroll: false });
    await user.click(screen.getByRole('tab', { name: /Overview/ }));
    expect(nav.replace).toHaveBeenLastCalledWith('/dashboard/ai-pentest/arun_92f3b1c07d4e5a68', { scroll: false });
  });
});

describe('honest results on the run page', () => {
  it('a COMPLETED run with 0 tests shows "Nothing was tested", no grade, and the numbers', () => {
    state.testsExecuted = 0;
    state.grade = 'A';
    setup();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Nothing was tested');
    expect(alert).toHaveTextContent('Tests run0');
    expect(alert).toHaveTextContent('Endpoints mapped1');
    expect(alert).toHaveTextContent('target is reachable');
    expect(screen.queryByRole('img', { name: 'Grade A' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Not graded' })).toBeInTheDocument();
  });

  it('a COMPLETED run with no mapped endpoints is also flagged', () => {
    setup('', makeRun({ ...COMPLETED } as never));
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing was tested');
  });

  it('a COMPLETED run that ran tests keeps its grade and has no warning', () => {
    setup();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Grade B' })).toBeInTheDocument();
  });

  it('while the test count is unknown nothing is flagged and nothing is graded', () => {
    state.testsExecuted = null;
    setup();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Grade/ })).not.toBeInTheDocument();
  });
});

describe('exports follow the same grade rule', () => {
  const exportAs = async (label: string) => {
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /export/i }));
    await user.click(await screen.findByRole('menuitem', { name: label }));
  };

  it('an ungraded run exports without the backend grade', async () => {
    state.testsExecuted = 0;
    state.grade = 'A';
    setup();
    await exportAs('Markdown');
    expect(exporters.exportExecutiveMarkdown).toHaveBeenCalledTimes(1);
    expect(exporters.exportExecutiveMarkdown.mock.calls[0][3].overall_risk_grade).toBeNull();
    await exportAs('SARIF 2.1.0');
    expect(exporters.exportSarifReport.mock.calls[0][3].overall_risk_grade).toBeNull();
  });

  it('a graded run exports its grade', async () => {
    setup();
    await exportAs('JSON');
    expect(exporters.exportAssessmentJson.mock.calls[0][3].overall_risk_grade).toBe('A');
  });
});
