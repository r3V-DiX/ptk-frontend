import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { resolveStatus } from '@/components/ui/status/status-map';

describe('resolveStatus', () => {
  it.each([
    ['COMPLETED', 'completed', 'Completed'], ['done', 'completed', 'Completed'], ['READY', 'completed', 'Ready'],
    ['FAILED', 'failed', 'Failed'], ['RUNNING', 'running', 'Running'], ['merging', 'running', 'Consolidating'],
    ['QUEUED', 'pending', 'Queued'], ['cancelled', 'cancelled', 'Cancelled'], ['timeout', 'warning', 'Timed out'],
    ['BLOCKED', 'warning', 'Blocked'], ['paused', 'paused', 'Paused'], ['in_progress', 'running', 'In progress'],
  ])('%s -> %s "%s"', (raw, kind, label) => {
    expect(resolveStatus(raw)).toEqual({ kind, label });
  });

  it('never leaks raw backend strings for unknown or empty values', () => {
    expect(resolveStatus('QUANTUM_PROBE')).toEqual({ kind: 'pending', label: 'Quantum probe' });
    expect(resolveStatus(null)).toEqual({ kind: 'pending', label: 'Unknown' });
  });
});

describe('StatusBadge', () => {
  it('renders the shared icon + neutral label, and lets callers override the label', () => {
    const { container, rerender } = render(<StatusBadge status="FAILED" />);
    expect(container.querySelector('.ptk-status')).toHaveAttribute('data-kind', 'failed');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Failed')).toBeInTheDocument();
    rerender(<StatusBadge status="running" label="Running (40%)" />);
    expect(screen.getByText('Running (40%)')).toBeInTheDocument();
  });
});
