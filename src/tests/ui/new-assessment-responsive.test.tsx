import React, { useSyncExternalStore } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';

const url = vi.hoisted(() => {
  const s = { search: '', listeners: new Set<() => void>(), push: [] as string[], replace: [] as string[] };
  const set = (href: string) => {
    s.search = href.includes('?') ? href.slice(href.indexOf('?')) : '';
    s.listeners.forEach((l) => l());
  };
  return { s, set };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: (href: string) => {
      url.s.push.push(href);
      url.set(href);
    },
    replace: (href: string) => {
      url.s.replace.push(href);
      url.set(href);
    },
  }),
  useSearchParams: () => {
    const q = useSyncExternalStore(
      (cb) => {
        url.s.listeners.add(cb);
        return () => url.s.listeners.delete(cb);
      },
      () => url.s.search,
      () => url.s.search,
    );
    return new URLSearchParams(q);
  },
}));

const data = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('@/features/ai-pentest/hooks/use-ai-pentest-data', () => ({
  useAIPentestData: () => data.value,
}));

const service = vi.hoisted(() => ({
  getTargetCredentials: vi.fn(),
  testCredential: vi.fn(),
  addCredential: vi.fn(),
  launchRun: vi.fn(),
}));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({
  aiPentestService: service,
}));
vi.mock('@/contexts/toast-context', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }),
}));

import { NewAssessmentFlow } from '@/features/ai-pentest/components/new/NewAssessmentFlow';

const ADMIN = {
  id: 'c1',
  role_name: 'admin',
  auth_type: 'bearer',
  is_baseline_role: true,
  is_active: true,
  validation_status: 'valid',
};

const TARGETS = [
  { id: 't1', host: 'api.example.com', is_verified: true },
  { id: 't2', host: 'shop.example.com', is_verified: false },
  { id: 't3', host: 'portal.example.com', is_verified: true },
];

function setData(over: Record<string, unknown> = {}) {
  data.value = {
    targets: TARGETS,
    isTargetsLoading: false,
    targetsMayBeTruncated: false,
    recentRuns: [],
    loadError: null,
    reload: vi.fn(),
    ...over,
  };
}

const open = (qs = '') => {
  url.set(`/dashboard/ai-pentest/new${qs}`);
  return render(<NewAssessmentFlow />);
};

const primary = () => document.querySelector('button[aria-describedby="aipf-reason"]') as HTMLButtonElement;

describe('New Assessment Flow – Responsive & Layout Verification', () => {
  beforeEach(() => {
    setReducedMotion(true);
    url.s.push = [];
    url.s.replace = [];
    url.set('/dashboard/ai-pentest/new');
    setData();
    service.getTargetCredentials.mockReset().mockResolvedValue([ADMIN]);
    service.testCredential.mockReset();
    service.launchRun.mockReset().mockResolvedValue(makeRun());
  });

  const widths = [358, 390, 500, 768, 1152, 1280, 1440, 1920, 2560, 3440];

  describe.each(widths)('Viewport width: %dpx', (width) => {
    it(`renders step 1 with accessible controls and zero-scroll root class at ${width}px`, () => {
      window.innerWidth = width;
      const { container } = open('?step=1');
      expect(container.querySelector('.aip-flow-shell')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1, name: 'New assessment' })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'New assessment steps' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 2, name: 'Choose a target' })).toBeInTheDocument();
      expect(primary()).toBeInTheDocument();
    });

    it(`renders step 2 with Act as, Thoroughness, and Mode at ${width}px`, async () => {
      window.innerWidth = width;
      open('?target=t1&step=2');
      expect(await screen.findByRole('heading', { level: 2, name: 'Act as' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 2, name: 'Thoroughness' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 2, name: 'Mode' })).toBeInTheDocument();
      expect(screen.getByRole('slider', { name: /Thoroughness/ })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: 'Read-only' })).toBeInTheDocument();
      expect(primary()).toBeInTheDocument();
    });

    it(`renders step 3 with Review and Start assessment button at ${width}px`, async () => {
      window.innerWidth = width;
      open('?target=t1&step=3');
      expect(await screen.findByRole('heading', { level: 2, name: 'Review' })).toBeInTheDocument();
      expect(primary()).toBeInTheDocument();
      expect(primary()).toHaveTextContent(/Start assessment/i);
    });
  });

  describe('Theme and resolution tests', () => {
    it('applies light theme attribute cleanly without breaking elements', () => {
      document.documentElement.setAttribute('data-theme', 'light');
      open('?target=t1&step=2');
      expect(screen.getByRole('slider', { name: /Thoroughness/ })).toBeInTheDocument();
      document.documentElement.removeAttribute('data-theme');
    });

    it('renders with dark theme default cleanly', () => {
      open('?target=t1&step=2');
      expect(screen.getByRole('slider', { name: /Thoroughness/ })).toBeInTheDocument();
    });

    it('maintains accessible primary action during live starting phase', async () => {
      const user = userEvent.setup();
      service.launchRun.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(makeRun()), 100)));
      open('?target=t1&step=3');
      await user.click(primary());
      expect(primary()).toHaveAttribute('aria-disabled', 'true');
    });
  });
});
