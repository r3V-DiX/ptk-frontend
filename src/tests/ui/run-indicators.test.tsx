import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LiveIndicator } from '@/features/ai-pentest/components/run/LiveIndicator';
import { NotGraded } from '@/features/ai-pentest/components/ui/NotGraded';

const NOW = 1_000_000;
const ago = (s: number) => NOW - s * 1000;

describe('LiveIndicator', () => {
  it('says "Live" with the age only when data refreshed within 15s', () => {
    const { container } = render(<LiveIndicator lastRefreshedAt={ago(4)} now={NOW} />);
    expect(container).toHaveTextContent('Live');
    expect(container).toHaveTextContent('Updated 4s ago');
    // The ticking age is not announced; only the state is.
    expect(screen.getByRole('status')).toHaveTextContent(/^Live$/);
  });

  it('drops "Live" between 15s and 30s and keeps showing the age', () => {
    const { container } = render(<LiveIndicator lastRefreshedAt={ago(20)} now={NOW} />);
    expect(container).toHaveTextContent('Updated 20s ago');
    expect(container).not.toHaveTextContent('Live');
  });

  it('shows an amber "Reconnecting…" when the last refresh is older than 30s', () => {
    const { container } = render(<LiveIndicator lastRefreshedAt={ago(45)} now={NOW} />);
    expect(container).toHaveTextContent('Reconnecting…');
    expect(container).toHaveTextContent('Updated 45s ago');
    expect(container.firstElementChild?.className).toContain('--sev-medium');
  });

  it('shows "Connecting…" before the first refresh, never "Live"', () => {
    const { container } = render(<LiveIndicator lastRefreshedAt={null} now={NOW} />);
    expect(container).toHaveTextContent('Connecting…');
    expect(container).not.toHaveTextContent('Live');
  });
});

describe('NotGraded', () => {
  it('is a labelled placeholder, not a grade', () => {
    render(<NotGraded />);
    expect(screen.getByRole('img', { name: 'Not graded' })).toBeInTheDocument();
  });
});
