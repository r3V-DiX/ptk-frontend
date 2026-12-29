import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';
import { RunStage } from '@/features/ai-pentest/components/run/RunStage';
import { ElapsedClock } from '@/features/ai-pentest/components/run/ElapsedClock';
import { RunMetrics } from '@/features/ai-pentest/components/run/RunMetrics';
import { SeverityRing } from '@/features/ai-pentest/components/ui/SeverityRing';
import { Stepper } from '@/features/ai-pentest/components/ui/Stepper';
import { isTimeLimited } from '@/features/ai-pentest/utils/run-health';

beforeEach(() => setReducedMotion(true));

const stage = (run: ReturnType<typeof makeRun>, extra: Partial<React.ComponentProps<typeof RunStage>> = {}) =>
  render(<RunStage run={run} reached={null} stopping={false} latestLog={undefined} lastRefreshedAt={null} pollingError={null} findingsCount={0} testsExecuted={3} endpointsMapped={4} {...extra} />);

describe('stage card states', () => {
  it('shows the progress ring with the real percent', () => {
    stage(makeRun({ status: 'COMPLETED', progress_percent: 100, completed_at: '2026-01-01T10:12:40Z' }));
    expect(screen.getByRole('progressbar', { name: 'Assessment progress' })).toHaveAttribute('aria-valuenow', '100');
  });

  it('marks the testing step when a completed run tested nothing', () => {
    stage(makeRun({ status: 'COMPLETED', progress_percent: 100 }), { testsExecuted: 0, findingsCount: 0 });
    expect(screen.getByText('(needs attention)').parentElement).toHaveTextContent('Testing');
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing was tested');
  });

  it('never says "Nothing was tested" for a completed run that recorded findings', () => {
    stage(makeRun({ status: 'COMPLETED', progress_percent: 100 }), { testsExecuted: 0, findingsCount: 7, verifiedProofs: 2, notTested: 5 });
    const alert = screen.getByRole('alert');
    expect(alert).not.toHaveTextContent('Nothing was tested');
    expect(alert).toHaveTextContent('Completed without active tests');
    expect(alert).toHaveTextContent('Tests run0');
    expect(alert).toHaveTextContent('Findings recorded7');
    expect(alert).toHaveTextContent('Verified proofs2');
    expect(alert).toHaveTextContent('Not tested5');
  });

  it('hides coverage-only counts when coverage is unavailable instead of showing a false zero', () => {
    stage(makeRun({ status: 'COMPLETED', progress_percent: 100 }), { testsExecuted: 0, findingsCount: 3 });
    expect(screen.getByRole('alert')).not.toHaveTextContent('Verified proofs');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Not tested');
  });

  it('a time-limit run says so, is not graded as complete, and shows no duration', () => {
    const run = makeRun({ status: 'COMPLETED', current_phase: 'Mission Time Limit Exceeded', progress_percent: 54, completed_at: null });
    expect(isTimeLimited(run)).toBe(true);
    stage(run);
    expect(screen.getByRole('alert')).toHaveTextContent('Stopped at the time limit');
    expect(screen.getByRole('alert')).toHaveTextContent('No security grade');
    render(<ElapsedClock run={run} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('shows how many planned tests ran when the plan is known', () => {
    stage(makeRun({ status: 'COMPLETED', completed_at: '2026-01-01T10:12:40Z' }), { testsPlanned: 6 });
    expect(screen.getByRole('progressbar', { name: 'Planned tests that ran' })).toHaveAttribute('aria-valuenow', '50');
  });
});

describe('summary cards and graphs', () => {
  it('renders every card with its number, extra and hint', () => {
    render(<RunMetrics metrics={[{ key: 'a', label: 'Findings', icon: <i />, value: '7', extra: <span>chips</span>, hint: 'hint text' }]} />);
    expect(screen.getByLabelText('Summary')).toHaveTextContent('Findings7chipshint text');
  });

  it('the severity ring describes every severity for screen readers', () => {
    render(<SeverityRing counts={{ critical: 0, high: 1, medium: 4, low: 3, info: 0 }} />);
    expect(screen.getByRole('img', { name: 'Findings by severity: 0 critical, 1 high, 4 medium, 3 low, 0 info' })).toBeInTheDocument();
  });

  it('a stepper stage can be flagged without changing the stage logic', () => {
    render(<Stepper status="COMPLETED" progressPercent={100} warn={['Complete']} />);
    expect(screen.getByText('(needs attention)')).toBeInTheDocument();
  });
});
