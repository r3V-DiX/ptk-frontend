import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AssessmentMap } from '@/features/ai-pentest/components/new/AssessmentMap';
import type { SummaryModel } from '@/features/ai-pentest/components/new/SummaryRows';

const BASE: SummaryModel = {
  host: 'api.example.com',
  roles: ['admin', 'user'],
  depth: 25,
  mode: 'read_only',
  modules: ['api_recon', 'sqli'],
  scopeIncluded: ['/api/*'],
  scopeExcluded: ['/logout'],
};

describe('AssessmentMap', () => {
  it('renders the v1 SVG unchanged when engine is v1 or omitted', () => {
    render(<AssessmentMap model={BASE} reduced step={2} />);
    expect(screen.getByRole('img', { name: /Assessment map: admin, user act on api\.example\.com/ })).toBeInTheDocument();
    expect(screen.queryByTestId('v2-pipeline-preview')).not.toBeInTheDocument();
  });

  it('renders the v2 staged pipeline preview with checkpoints, roles, tests, and scope chips', () => {
    render(<AssessmentMap model={{ ...BASE, engine: 'v2' }} reduced step={2} />);
    expect(screen.getByTestId('v2-pipeline-preview')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();

    for (const label of [
      'Target',
      'Public discovery and host approval',
      'Auth and business context',
      'Logged-in crawl',
      'Endpoint testing and safe proof',
      'Verified report',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getAllByText('Checkpoint')).toHaveLength(3);
    expect(screen.getByText('admin, user')).toBeInTheDocument();
    expect(screen.getByText('2 tests · Balanced')).toBeInTheDocument();
    expect(screen.getByText('/api/*')).toBeInTheDocument();
    expect(screen.getByText('/logout')).toBeInTheDocument();
  });
});
