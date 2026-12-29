import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { makeRun } from './fixtures';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/features/ai-pentest/hooks/use-ai-pentest-data', () => ({
  useAIPentestData: () => ({ targets: [], activeRun: null, setActiveRun: vi.fn(), recentRuns: [], setRecentRuns: vi.fn() }),
}));
vi.mock('@/features/ai-pentest/hooks/use-active-run-stream', () => ({ useActiveRunStream: () => ({ logs: [], setDbFindings: vi.fn() }) }));
vi.mock('@/features/ai-pentest/hooks/use-ai-pentest-actions', () => ({ useAIPentestActions: () => ({ cancel: vi.fn() }) }));
vi.mock('@/features/ai-pentest/hooks/use-now', () => ({ useNow: () => 0 }));

import { useAssessmentWorkspace } from '@/features/ai-pentest/hooks/use-assessment-workspace';

describe('every entry point opens the New assessment page with the right prefill', () => {
  const ws = () => renderHook(() => useAssessmentWorkspace()).result.current;

  it('the hub button and the empty state start at step 1 with nothing prefilled', () => {
    ws().startAssessment();
    expect(push).toHaveBeenLastCalledWith('/dashboard/ai-pentest/new?step=1');
  });

  it('quick start preselects the target and lands on step 2', () => {
    ws().startAssessment('t1');
    expect(push).toHaveBeenLastCalledWith('/dashboard/ai-pentest/new?target=t1&step=2');
  });

  it('the target page tab locks the target', () => {
    ws().startAssessment('t1', true);
    expect(push).toHaveBeenLastCalledWith('/dashboard/ai-pentest/new?target=t1&lock=1&step=2');
  });

  it('Run again prefills depth, tests and scope and never the mode', () => {
    ws().startAgain(makeRun({ options: { mode: 'allow_state_changes', roles: ['admin'], max_iterations: 60, test_modules: ['sqli', 'priv_esc'], scope_included: [], scope_excluded: ['/logout'] } }));
    const href = push.mock.lastCall?.[0] as string;
    expect(href).toBe('/dashboard/ai-pentest/new?target=t1&step=2&depth=60&modules=sqli%2Cpriv_esc&include=&exclude=%2Flogout');
    expect(href).not.toMatch(/mode|allow|admin/i);
  });
});
