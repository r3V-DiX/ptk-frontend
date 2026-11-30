import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';

vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: {} }));

import { RunHeader } from '@/features/ai-pentest/components/run/RunHeader';
import { OverviewTab } from '@/features/ai-pentest/components/run/OverviewTab';
import { RunPageState } from '@/features/ai-pentest/components/RunPageState';

const NOW = Date.parse('2026-01-01T12:00:00Z');
const handlers = { onStop: vi.fn(), onRunAgain: vi.fn(), onExport: vi.fn(), onDelete: vi.fn(), onSteer: vi.fn(), onAsk: vi.fn() };
const done = makeRun({ status: 'COMPLETED', progress_percent: 100, started_at: '2026-01-01T10:00:00', completed_at: '2026-01-01T10:12:40Z' });

beforeEach(() => {
  setReducedMotion(true);
  vi.clearAllMocks();
});

describe('run page header', () => {
  it('shows back link, host with status badge and the finished actions, without id or "Read-only"', () => {
    const { container } = render(<RunHeader run={done} host="api.example.com" now={NOW} {...handlers} />);
    expect(screen.getByRole('link', { name: /AI Pentest/ })).toHaveAttribute('href', '/dashboard/ai-pentest');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('api.example.com');
    expect(screen.getByText('Completed')).toBeInTheDocument();
    for (const name of ['Ask agent', 'Run again', 'Export']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Steer' })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/#92f3b1c0|arun_|Read-only|Mode/);
  });

  it('shows the true duration from UTC timestamps, not the time-zone offset', () => {
    render(<RunHeader run={done} host="api.example.com" now={NOW} {...handlers} />);
    expect(screen.getByText(/Duration/)).toHaveTextContent('Duration 12m 40s');
  });

  it('omits the duration of a finished run without a finish time', () => {
    render(<RunHeader run={makeRun({ status: 'FAILED', completed_at: null })} host="api.example.com" now={NOW} {...handlers} />);
    expect(screen.queryByText(/Duration/)).not.toBeInTheDocument();
  });

  it('an active run offers Ask agent, Steer and Stop, and shows elapsed time', async () => {
    render(<RunHeader run={makeRun({ started_at: '2026-01-01T11:50:00' })} host="api.example.com" now={NOW} {...handlers} />);
    expect(screen.getByText(/Elapsed/)).toHaveTextContent('Elapsed 10:00');
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Steer' }));
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: 'Ask agent' }));
    expect(handlers.onSteer).toHaveBeenCalled();
    expect(handlers.onStop).toHaveBeenCalled();
    expect(handlers.onAsk).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Run again' })).not.toBeInTheDocument();
  });

  it('only mentions the mode when changes are allowed', () => {
    const { rerender } = render(<RunHeader run={done} host="h" now={NOW} {...handlers} />);
    expect(screen.queryByText('Changes allowed')).not.toBeInTheDocument();
    rerender(<RunHeader run={{ ...done, options: { mode: 'allow_state_changes' } }} host="h" now={NOW} {...handlers} />);
    expect(screen.getByText('Changes allowed')).toBeInTheDocument();
  });

  it('Run again calls back', async () => {
    render(<RunHeader run={done} host="api.example.com" now={NOW} {...handlers} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Run again' }));
    expect(handlers.onRunAgain).toHaveBeenCalled();
  });
});

describe('run id label', () => {
  const tabProps = { host: 'api.example.com', findings: [], grade: null, onOpenFinding: vi.fn(), onShowAll: vi.fn(), onExport: vi.fn() };

  it('shows the full id in a copyable label in the Overview tab and copies it', async () => {
    const user = userEvent.setup();
    render(<OverviewTab run={done} {...tabProps} />);
    const label = screen.getByRole('button', { name: /arun_92f3b1c07d4e5a68/ });
    expect(label).toHaveAttribute('title', 'Copy run ID');
    await user.click(label);
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe('arun_92f3b1c07d4e5a68');
  });
});

describe('run page loading state', () => {
  it('uses the shared shimmer skeleton', () => {
    const { container } = render(<RunPageState error={null} onRetry={vi.fn()} />);
    expect(container.querySelectorAll('.ptk-skeleton')).toHaveLength(2);
  });
});
