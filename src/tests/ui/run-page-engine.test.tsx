// RunPage picks the v2 page only for engine "v2". v1 runs, and runs with no engine, render exactly as before.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';
import { EMPTY_NODES, applyNodeEvent } from '@/features/ai-pentest/utils/run-nodes';
import type { AgentNodeEvent } from '@/features/ai-pentest/types';

const nav = vi.hoisted(() => ({ search: '' }));
const state = vi.hoisted(() => ({ run: null as unknown, nodes: null as unknown }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/dashboard/ai-pentest/arun_92f3b1c07d4e5a68',
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/contexts/breadcrumb-context', () => ({ useSetBreadcrumbTrail: () => undefined }));
vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: { getAuditReport: vi.fn(), submitRunInput: vi.fn(), getTargetCredentials: vi.fn().mockResolvedValue([]) } }));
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
  useRunInsights: () => ({ tests: [], coverage: null, error: null, isLoading: false, testsExecuted: 0, reload: vi.fn(), retest: vi.fn() }),
  useAuditReport: () => ({ report: null, isLoading: false }),
}));
vi.mock('@/features/ai-pentest/hooks/use-run-result', () => ({ useRunResult: () => ({ result: { grade: null, counts: null }, isLoading: false }) }));
vi.mock('@/features/ai-pentest/hooks/use-card-spotlight', () => ({ useCardSpotlight: () => undefined }));
vi.mock('@/features/ai-pentest/components/WorkspaceOverlays', () => ({ WorkspaceOverlays: () => null }));
vi.mock('@/features/ai-pentest/components/steering/MissionSteerModal', () => ({ MissionSteerModal: () => null }));
vi.mock('@/features/ai-pentest/components/side-questions/SideQuestionDrawer', () => ({ SideQuestionDrawer: () => null }));
vi.mock('@/features/ai-pentest/components/run/GraphPanel', () => ({ GraphPanel: () => <div>graph-panel</div> }));
vi.mock('@/features/ai-pentest/components/coverage', () => ({ CoverageLedgerView: () => <div>ledger-view</div> }));
// The canvas has its own tests; here only the choice of page matters.
vi.mock('@/features/ai-pentest/components/v2/graph/ExecutionGraph', () => ({ ExecutionGraph: () => <div data-testid="exec-graph" /> }));
vi.mock('@/features/ai-pentest/hooks/use-surface-source', () => ({ useSurfaceSource: () => ({ connect: () => ({ close: () => undefined, refresh: () => undefined }) }) }));
vi.mock('@/features/ai-pentest/hooks/use-run-nodes', () => ({ useRunNodes: () => ({ nodes: state.nodes, error: null, refresh: vi.fn() }) }));

import { RunPage } from '@/features/ai-pentest/components/RunPage';

const ev = (node_id: string, st: AgentNodeEvent['state'], seq: number, branch: string | null): AgentNodeEvent => ({ node_id, branch, state: st, sub_status: null, progress: 0, started_at: null, ended_at: null, seq });

function setup(run: unknown) {
  state.run = run;
  return render(<RunPage runId="arun_92f3b1c07d4e5a68" />);
}

beforeEach(() => {
  setReducedMotion(true);
  nav.search = '';
  state.nodes = EMPTY_NODES;
});

describe('RunPage engine gate', () => {
  it('engine "v2" renders the v2 page with v2 tabs, not the v1 tabs', () => {
    const { container } = setup(makeRun({ status: 'RUNNING', engine: 'v2' } as never));
    expect(container.querySelector('[data-engine="v2"]')).not.toBeNull();
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
    const tabs = within(screen.getByRole('tablist')).getAllByRole('tab').map((t) => t.textContent?.replace(/\d+$/, '').trim());
    expect(tabs).toEqual(['Workflow', 'Attack surface map', 'Overview', 'Findings', 'Tests', 'Activity']);
  });

  it.each([['v1', { engine: 'v1' }], ['no engine', {}]])('%s renders the existing page with its five tabs', (_name, extra) => {
    const { container } = setup(makeRun({ status: 'RUNNING', ...extra } as never));
    expect(container.querySelector('[data-engine="v2"]')).toBeNull();
    expect(screen.queryByTestId('exec-graph')).toBeNull();
    const tabs = within(screen.getByRole('tablist')).getAllByRole('tab').map((t) => t.textContent?.replace(/\d+$/, '').trim());
    expect(tabs).toEqual(['Overview', 'Findings', 'Tests', 'Attack surface', 'Activity']);
    expect(screen.getByRole('button', { name: /Steer/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ask agent/ })).toBeInTheDocument();
  });

  it('v2 keeps Stop but does not offer Steer or Ask agent', () => {
    setup(makeRun({ status: 'RUNNING', engine: 'v2' } as never));
    expect(screen.getByRole('button', { name: /Stop/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Steer/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Ask agent/ })).toBeNull();
  });

  it('v2 shows the credential prompt when the manual-input node waits, and none otherwise', () => {
    state.nodes = applyNodeEvent(EMPTY_NODES, ev('manual', 'waiting', 4, 'auth'));
    const { unmount } = setup(makeRun({ status: 'WAITING_FOR_INPUT', engine: 'v2' } as never));
    expect(screen.getByTestId('run-input-prompt')).toHaveAttribute('data-gate', 'credentials');
    unmount();
    state.nodes = EMPTY_NODES;
    setup(makeRun({ status: 'RUNNING', engine: 'v2' } as never));
    expect(screen.queryByTestId('run-input-prompt')).toBeNull();
  });

  it('v2 on an ended run shows the graph and no input prompt', () => {
    setup(makeRun({ status: 'COMPLETED', completed_at: '2026-01-01T10:30:00Z', engine: 'v2' } as never));
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
    expect(screen.queryByTestId('run-input-prompt')).toBeNull();
  });
});
