import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PublicDiscoveryPanel } from '@/features/ai-pentest/components/v2/panels/PublicDiscoveryPanel';
import { MOCK_PUBLIC_DISCOVERY } from '@/features/ai-pentest/mock/v2-part-d-mock';

describe('PublicDiscoveryPanel', () => {
  it('renders subdomains, probed count, directories, and marks unapproved hosts as Found, not scanned', () => {
    render(<PublicDiscoveryPanel data={MOCK_PUBLIC_DISCOVERY} />);
    expect(screen.getByText('Public discovery results')).toBeInTheDocument();
    expect(screen.getByText('app.example.test')).toBeInTheDocument();
    expect(screen.getByText('api.example.test')).toBeInTheDocument();
    expect(screen.getByText('Found, not scanned')).toBeInTheDocument();
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByText('Blocked')).toBeInTheDocument();
    expect(screen.getByText('Outside firewall allowlist')).toBeInTheDocument();
    expect(screen.getByText('/api/v1/health')).toBeInTheDocument();
    expect(screen.getByText('/swagger.json')).toBeInTheDocument();
  });
});
