import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ElapsedClock } from '@/features/ai-pentest/components/run/ElapsedClock';
import { elapsedSeconds, runDurationSeconds } from '@/features/ai-pentest/utils/run-metrics';
import { mergeRun } from '@/features/ai-pentest/utils/run-events';
import type { AgentRun } from '@/features/ai-pentest/types';

function makeRun(overrides: Partial<AgentRun> = {}): AgentRun {
  return {
    id: 'run-timer-1',
    target_id: 'target-1',
    scan_id: null,
    org_id: 'org-1',
    created_by: 'user-1',
    status: 'SURFACE_MAPPING',
    current_phase: 'Testing endpoints',
    progress_percent: 45,
    detected_frameworks: [],
    surface_map: { target_id: 'target-1', base_url: 'https://example.test', endpoints: {} },
    role_boundary_matrix: {},
    findings_count: 0,
    options: { original_started_at: '2026-12-22T10:00:00Z' },
    started_at: '2026-12-22T10:00:00Z',
    completed_at: null,
    ...overrides,
  };
}

describe('Global assessment duration timer consistency', () => {
  it('preserves original_started_at across endpoint job claims and approval resumes in mergeRun', () => {
    const initial = makeRun({
      status: 'WAITING_FOR_INPUT',
      started_at: '2026-12-22T10:00:00Z',
      options: { original_started_at: '2026-12-22T10:00:00Z' },
    });

    // Simulate a poll or WS update where started_at was bumped by a job claim without original_started_at
    const bumpedWithoutOpt = makeRun({
      status: 'SURFACE_MAPPING',
      started_at: '2026-12-22T10:05:30Z',
      options: {},
    });
    const merged1 = mergeRun(initial, bumpedWithoutOpt);
    expect(merged1.started_at).toBe('2026-12-22T10:00:00Z');

    // Simulate an update that carries original_started_at even if started_at differs
    const withOrigOpt = makeRun({
      status: 'SURFACE_MAPPING',
      started_at: '2026-12-22T10:08:00Z',
      options: { original_started_at: '2026-12-22T10:00:00Z' },
    });
    const merged2 = mergeRun(null, withOrigOpt);
    expect(merged2.started_at).toBe('2026-12-22T10:00:00Z');
  });

  it('computes elapsedSeconds and runDurationSeconds from original_started_at', () => {
    const run = makeRun({
      status: 'COMPLETED',
      started_at: '2026-12-22T10:05:00Z',
      completed_at: '2026-12-22T10:12:34Z',
      options: { original_started_at: '2026-12-22T10:00:00Z' },
    });

    expect(runDurationSeconds(run)).toBe(12 * 60 + 34);
    expect(elapsedSeconds(run, Date.parse('2026-12-22T11:00:00Z'))).toBe(12 * 60 + 34);
  });

  it('renders fixed final duration for completed runs and preserves it across remounts', () => {
    const completedRun = makeRun({
      status: 'COMPLETED',
      started_at: '2026-12-22T10:00:00Z',
      completed_at: '2026-12-22T10:07:15Z',
    });

    const { unmount } = render(<ElapsedClock run={completedRun} />);
    expect(screen.getByText('07:15')).toBeInTheDocument();
    unmount();

    render(<ElapsedClock run={completedRun} />);
    expect(screen.getByText('07:15')).toBeInTheDocument();
  });
});
