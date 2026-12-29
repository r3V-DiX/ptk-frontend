// The dev route: 404 unless the flag is on, and the preview never touches the API.
import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from './setup';

const service = vi.hoisted(() => ({ getNodes: vi.fn(), submitRunInput: vi.fn(), getTargetCredentials: vi.fn(), addCredential: vi.fn() }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: service }));
vi.mock('next/navigation', () => ({
  notFound: () => { throw new Error('NEXT_NOT_FOUND'); },
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/features/ai-pentest/components/v2/graph/ExecutionGraph', () => ({ ExecutionGraph: () => <div data-testid="exec-graph" /> }));
vi.mock('@/contexts/websocket-context', () => ({ useWebSocket: () => ({ subscribe: () => () => undefined }) }));

import V2DevPreviewPage from '@/app/dashboard/ai-pentest/dev-preview/v2/page';

beforeEach(() => {
  setReducedMotion(true);
  vi.useFakeTimers();
  Object.values(service).forEach((f) => f.mockReset());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('v2 dev preview route', () => {
  it('answers 404 when the flag is off', () => {
    vi.stubEnv('NEXT_PUBLIC_AIP_V2_MOCK', '');
    expect(() => render(<V2DevPreviewPage />)).toThrow('NEXT_NOT_FOUND');
  });

  it('answers 404 in production even with the flag on', () => {
    vi.stubEnv('NEXT_PUBLIC_AIP_V2_MOCK', '1');
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => render(<V2DevPreviewPage />)).toThrow('NEXT_NOT_FOUND');
  });

  // Raised from default 5s: fake-timer loop and full preview render can exceed 5s under full-suite CPU load.
  it('with the flag on it plays the mock, asks for a login, and never calls the API', async () => {
    vi.stubEnv('NEXT_PUBLIC_AIP_V2_MOCK', '1');
    vi.stubEnv('NODE_ENV', 'development');
    render(<V2DevPreviewPage />);
    expect(screen.getByRole('group', { name: 'Mock player' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to AI Pentest' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'New assessment' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument();
    expect(screen.getByTestId('exec-graph')).toBeInTheDocument();
    // Play until the script stops at its first question.
    for (let i = 0; i < 400 && !screen.queryByTestId('run-input-prompt'); i += 1) await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(screen.getByTestId('run-input-prompt')).toBeInTheDocument();
    expect(Object.values(service).every((f) => f.mock.calls.length === 0)).toBe(true);
  }, 20000);
});
