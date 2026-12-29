import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useRef } from 'react';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';

vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: {} }));

import { ActivityEntry } from '@/features/ai-pentest/components/run/ActivityEntry';
import { ActivityFeed } from '@/features/ai-pentest/components/run/ActivityFeed';
import { ActivityHealth } from '@/features/ai-pentest/components/run/ActivityHealth';
import { ElapsedClock } from '@/features/ai-pentest/components/run/ElapsedClock';
import { RunStatusBadge } from '@/features/ai-pentest/components/ui/RunStatusBadge';
import { Stepper } from '@/features/ai-pentest/components/ui/Stepper';
import { RUN_LIMITS } from '@/features/ai-pentest/constants/run-page';
import { getActivityHealth } from '@/features/ai-pentest/utils/freshness';
import { elapsedSeconds, runDurationSeconds } from '@/features/ai-pentest/utils/run-metrics';
import { currentStage, deriveSteps, getRunStatus, isStopping, reachedStatus } from '@/features/ai-pentest/utils/run-status';
import { formatClockTime, parseApiTime } from '@/features/ai-pentest/utils/time';
import { formatStarted } from '@/features/ai-pentest/utils/run-display';

const log = (id: string, ts = '2026-01-01T10:00:00') => ({ id, agent_run_id: 'r', timestamp: ts, phase: 'p', log_type: 'thought' as const, message: `message ${id}` });
const states = (status: string, reached?: string | null) => deriveSteps(status, 0, reached).map((s) => s.state);

beforeEach(() => setReducedMotion(true));
afterEach(() => vi.useRealTimers());

describe('API time: naive timestamps are UTC', () => {
  it('reads a naive timestamp as UTC, with or without a zone suffix', () => {
    const utc = Date.parse('2026-01-01T09:48:00Z');
    expect(parseApiTime('2026-01-01T09:48:00')).toBe(utc);
    expect(parseApiTime('2026-01-01 09:48:00')).toBe(utc);
    expect(parseApiTime('2026-01-01T09:48:00.123456')).toBe(utc + 123);
    expect(parseApiTime('2026-01-01T09:48:00Z')).toBe(utc);
    expect(parseApiTime('2026-01-01T15:18:00+05:30')).toBe(utc);
    expect(parseApiTime(null)).toBeNull();
  });

  it('reads Postgres-style short offsets ("+00", "+05:30") as the same instant, not as invalid or local time', () => {
    const utc = Date.parse('2026-01-01T09:48:00Z');
    expect(parseApiTime('2026-01-01 09:48:00+00')).toBe(utc);
    expect(parseApiTime('2026-01-01T15:18:00+05:30')).toBe(utc);
    expect(parseApiTime('2026-01-01T04:48:00-05')).toBe(utc);
    expect(formatClockTime('2026-01-01 09:48:00+00')).toBe(formatClockTime('2026-01-01T09:48:00Z'));
  });

  it('elapsed and duration agree whether a timestamp carries a zone or not (no 5h30m skew)', () => {
    const run = { started_at: '2026-01-01T09:48:00', completed_at: '2026-01-01T09:58:30Z' };
    expect(runDurationSeconds(run)).toBe(630);
    expect(elapsedSeconds({ started_at: '2026-01-01T09:48:00' }, Date.parse('2026-01-01T09:50:05Z'))).toBe(125);
  });

  it('shows the same clock time for Started and for an activity row', () => {
    const naive = '2026-01-01T09:48:00';
    const expected = new Date(Date.parse('2026-01-01T09:48:00Z')).toLocaleTimeString(undefined, { hour12: false });
    expect(formatClockTime(naive)).toBe(expected);
    expect(formatClockTime(naive)).toBe(formatClockTime('2026-01-01T09:48:00Z'));
    expect(formatClockTime('not a date')).toBe('');
    render(<ActivityEntry log={log('1', naive)} fresh={false} />);
    expect(screen.getByText(expected)).toBeInTheDocument();
    // formatStarted reads the same instant
    const started = formatStarted(naive, Date.parse('2026-01-01T12:00:00Z'));
    expect(started).toContain(new Date(Date.parse('2026-01-01T09:48:00Z')).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }));
  });
});

describe('status and stage mapping', () => {
  it('maps every known status to its stage', () => {
    expect(states('PENDING')).toEqual(['active', 'pending', 'pending', 'pending']);
    expect(states('SURFACE_MAPPING')).toEqual(['done', 'active', 'pending', 'pending']);
    expect(states('ATTACK_PLANNING')).toEqual(['done', 'done', 'active', 'pending']);
    expect(states('COMPLETED')).toEqual(['done', 'done', 'done', 'done']);
    expect(currentStage('SURFACE_MAPPING')).toBe('Mapping surface');
    expect(currentStage('FAILED')).toBeNull();
  });

  it('places a stopped run at the last status it had while live, with no progress guess', () => {
    expect(states('FAILED', 'SURFACE_MAPPING')).toEqual(['done', 'stopped', 'pending', 'pending']);
    expect(states('CANCELLED', 'ATTACK_PLANNING')).toEqual(['done', 'done', 'stopped', 'pending']);
    // Unknown: nothing is marked, whatever the percent is.
    expect(deriveSteps('FAILED', 90, null).every((s) => s.state === 'pending')).toBe(true);
  });

  it('derives the reached status from what was seen live, then from the data', () => {
    expect(reachedStatus('SURFACE_MAPPING', 12, 4)).toBe('SURFACE_MAPPING');
    expect(reachedStatus(null, 12, 4)).toBe('ATTACK_PLANNING');
    expect(reachedStatus(null, 0, 4)).toBe('SURFACE_MAPPING');
    expect(reachedStatus(null, null, 0)).toBeNull();
  });

  it('never shows a raw status string: unknown statuses read as a friendly label and keep running', () => {
    expect(getRunStatus('MUTATING')).toMatchObject({ label: 'Testing', tone: 'running', isActive: true });
    expect(getRunStatus('FINALIZING').label).toBe('Finishing up');
    expect(getRunStatus('QUANTUM_PROBE')).toEqual({ label: 'In progress', tone: 'running', isActive: true });
    render(<RunStatusBadge status="QUANTUM_PROBE" />);
    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.queryByText(/QUANTUM/)).not.toBeInTheDocument();
    expect(states('QUANTUM_PROBE')).toEqual(['done', 'done', 'active', 'pending']);
  });

  it('Stepper marks the stopped step for a failed run from the reached status', () => {
    render(<Stepper status="FAILED" progressPercent={90} reached="SURFACE_MAPPING" />);
    expect(screen.getByText('(stopped here)').parentElement).toHaveTextContent('Mapping surface');
  });
});

describe('stop flow', () => {
  const base = { requestedFor: null, runId: 'r1', cancelling: false, status: 'ATTACK_PLANNING' };
  it('is stopping while the request is in flight, and after it until the run is terminal', () => {
    expect(isStopping(base)).toBe(false);
    expect(isStopping({ ...base, cancelling: true })).toBe(true);
    expect(isStopping({ ...base, requestedFor: 'r1' })).toBe(true);
    expect(isStopping({ ...base, requestedFor: 'other-run' })).toBe(false);
    expect(isStopping({ ...base, requestedFor: 'r1', status: 'CANCELLED' })).toBe(false);
    expect(isStopping({ ...base, requestedFor: 'r1', status: 'COMPLETED' })).toBe(false);
  });
});

describe('elapsed tick', () => {
  it('ticks every second while the run is active, with no list of recent runs involved', () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse('2026-01-01T10:10:00Z'));
    render(<ElapsedClock run={makeRun({ started_at: '2026-01-01T10:00:00' })} />);
    expect(screen.getByText('10:00')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByText('10:03')).toBeInTheDocument();
  });

  it('stops ticking once the run has ended', () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse('2026-01-01T10:20:00Z'));
    render(<ElapsedClock run={makeRun({ status: 'COMPLETED', started_at: '2026-01-01T10:00:00', completed_at: '2026-01-01T10:12:40Z' })} />);
    expect(screen.getByText('12:40')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText('12:40')).toBeInTheDocument();
  });

  it('re-renders only the clock, not the component that contains it', () => {
    vi.useFakeTimers();
    let renders = 0;
    function Page() {
      const count = useRef(0);
      count.current += 1;
      renders = count.current;
      return <ElapsedClock run={makeRun()} />;
    }
    render(<Page />);
    act(() => { vi.advanceTimersByTime(4000); });
    expect(renders).toBe(1);
  });
});

describe('activity health', () => {
  it('is active, quiet, then stalled by how long the agent has been silent', () => {
    const now = 1_000_000;
    const h = (s: number) => getActivityHealth(now - s * 1000, now, RUN_LIMITS.quietAfterS, RUN_LIMITS.stalledAfterS).state;
    expect([h(5), h(30), h(125)]).toEqual(['active', 'quiet', 'stalled']);
    expect(getActivityHealth(now + 5000, now, 20, 90).ageSeconds).toBe(0);
  });

  it('says it may be stuck when stalled, without announcing the ticking age', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const { container } = render(<ActivityHealth lastActivityAt={1_000_000 - 125_000} />);
    expect(container).toHaveTextContent('No activity for 2m. It may be stuck.');
    expect(container.querySelector('[aria-live], [role="status"]')).toBeNull();
  });
});

describe('activity feed', () => {
  it('renders only the newest rows and loads older ones on demand', async () => {
    const logs = Array.from({ length: RUN_LIMITS.activityWindow + 50 }, (_, i) => log(String(i)));
    render(<ActivityFeed entries={logs} emptyText="none" />);
    expect(screen.getAllByText(/^message /)).toHaveLength(RUN_LIMITS.activityWindow);
    expect(screen.queryByText('message 0')).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: /Show earlier entries \(50\)/ }));
    expect(screen.getAllByText(/^message /)).toHaveLength(RUN_LIMITS.activityWindow + 50);
  });

  it('animates only rows that arrive after it was shown, and keeps the jump button hidden while following', () => {
    const { container, rerender } = render(<ActivityFeed entries={[log('1')]} emptyText="none" />);
    expect(container.querySelectorAll('.aip-rise')).toHaveLength(0);
    rerender(<ActivityFeed entries={[log('1'), log('2')]} emptyText="none" />);
    expect(container.querySelectorAll('.aip-rise')).toHaveLength(1);
    expect(screen.getByText('message 2').closest('.aip-rise')).not.toBeNull();
    expect(container.querySelector('.aip-jump')).not.toHaveAttribute('data-on');
  });
});
