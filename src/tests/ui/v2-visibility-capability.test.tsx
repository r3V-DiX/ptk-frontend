import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import { setReducedMotion } from './setup';

// New assessment wizard: v2 visibility vs execution, driven by GET /agent-runs/capabilities for the ACTIVE org.
const nav = vi.hoisted(() => ({ search: '?target=t1&step=2' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(nav.search),
}));
const data = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('@/features/ai-pentest/hooks/use-ai-pentest-data', () => ({ useAIPentestData: () => data.value }));
const service = vi.hoisted(() => ({ getTargetCredentials: vi.fn(), testCredential: vi.fn(), addCredential: vi.fn(), launchRun: vi.fn(), getCapabilities: vi.fn() }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: service }));
vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));

import AuthContext from '@/contexts/auth-context';
import { NewAssessmentFlow } from '@/features/ai-pentest/components/new/NewAssessmentFlow';
import { parseV2Capabilities } from '@/features/ai-pentest/utils/capabilities';

const caps = (over: Record<string, unknown> = {}) => ({
  engines: ['v1'], v2_phase2: false, v2_phase3: false, v2_phase4: false, v2_phase5: false, ...over,
});
const ADMIN = { id: 'c1', role_name: 'admin', auth_type: 'bearer', is_baseline_role: true, is_active: true, validation_status: 'valid' };

const withOrg = (orgId: string) => (
  <AuthContext.Provider value={{ activeOrgId: orgId } as never}>
    <NewAssessmentFlow />
  </AuthContext.Provider>
);
const engineGroup = () => screen.queryByRole('radiogroup', { name: 'Engine' });
const v2Radio = () => screen.getByRole('radio', { name: 'Workflow (v2)' }) as HTMLInputElement;
const ready = () => screen.findByRole('heading', { name: 'Act as' });

beforeEach(() => {
  setReducedMotion(true);
  delete process.env.NEXT_PUBLIC_AIP_V2_ENABLED;   // the point: visibility must not need the build flag
  nav.search = '?target=t1&step=2';
  data.value = { targets: [{ id: 't1', host: 'api.example.com', is_verified: true }], isTargetsLoading: false, targetsMayBeTruncated: false, recentRuns: [], loadError: null, reload: vi.fn() };
  service.getTargetCredentials.mockReset().mockResolvedValue([ADMIN]);
  service.getCapabilities.mockReset();
});

describe('parseV2Capabilities', () => {
  it.each([
    ['visible + executable', caps({ engines: ['v1', 'v2'], v2_visible: true }), false, { visible: true, executable: true }],
    ['visible only', caps({ v2_visible: true }), false, { visible: true, executable: false }],
    ['not visible', caps({ v2_visible: false }), true, { visible: false, executable: false }],
    ['executable implies visible even if the field disagrees', caps({ engines: ['v1', 'v2'], v2_visible: false }), false, { visible: true, executable: true }],
    ['field missing, build flag on, v2 listed (older backend)', caps({ engines: ['v1', 'v2'] }), true, { visible: true, executable: true }],
    ['field missing, build flag off (older backend)', caps({ engines: ['v1', 'v2'] }), false, { visible: false, executable: false }],
    ['field missing, v1 only', caps(), true, { visible: false, executable: false }],
    ['non-boolean field is ignored', caps({ engines: ['v1', 'v2'], v2_visible: 'yes' }), true, { visible: true, executable: true }],
    ['unreadable body', 'nope', true, { visible: false, executable: false }],
    ['null body', null, true, { visible: false, executable: false }],
  ])('%s', (_n, raw, flag, expected) => {
    expect(parseV2Capabilities(raw, flag)).toEqual(expected);
  });
});

describe('wizard engine selector from backend capability (no build flag)', () => {
  it('visible + executable: selector shown and v2 can be chosen', async () => {
    service.getCapabilities.mockResolvedValue(caps({ engines: ['v1', 'v2'], v2_visible: true }));
    render(withOrg('org_a'));
    await ready();
    expect(await screen.findByRole('radiogroup', { name: 'Engine' })).toBeInTheDocument();
    expect(v2Radio().disabled).toBe(false);
    expect(screen.queryByText(/not enabled for running assessments/)).not.toBeInTheDocument();
  });

  it('not visible: no selector, no summary row', async () => {
    service.getCapabilities.mockResolvedValue(caps({ v2_visible: false }));
    render(withOrg('org_a'));
    await ready();
    await waitFor(() => expect(service.getCapabilities).toHaveBeenCalled());
    expect(engineGroup()).not.toBeInTheDocument();
    expect(within(screen.getByRole('complementary', { name: 'Summary' })).queryByText('Engine')).not.toBeInTheDocument();
  });

  it('visible but not executable: selector shown, v2 disabled with a clear message, and v1 is what would run', async () => {
    nav.search = '?target=t1&step=2&engine=v2';                 // even a deep link to v2 must not select it
    service.getCapabilities.mockResolvedValue(caps({ v2_visible: true }));
    render(withOrg('org_a'));
    await ready();
    await screen.findByRole('radiogroup', { name: 'Engine' });
    expect(v2Radio().disabled).toBe(true);
    expect(v2Radio().checked).toBe(false);
    expect(screen.getByRole('radio', { name: 'Standard (v1)' })).toBeChecked();
    expect(screen.getByText(/not enabled for running assessments/i)).toBeInTheDocument();
    expect(within(screen.getByRole('complementary', { name: 'Summary' })).getByText('Standard (v1)')).toBeInTheDocument();
  });

  it('missing field, older backend, build flag on: old behaviour (engines decides)', async () => {
    process.env.NEXT_PUBLIC_AIP_V2_ENABLED = '1';
    try {
      service.getCapabilities.mockResolvedValue(caps({ engines: ['v1', 'v2'] }));
      render(withOrg('org_a'));
      await ready();
      await screen.findByRole('radiogroup', { name: 'Engine' });
      expect(v2Radio().disabled).toBe(false);
    } finally { delete process.env.NEXT_PUBLIC_AIP_V2_ENABLED; }
  });

  it('missing field, older backend, build flag off: hidden as before', async () => {
    service.getCapabilities.mockResolvedValue(caps({ engines: ['v1', 'v2'] }));
    render(withOrg('org_a'));
    await ready();
    await waitFor(() => expect(service.getCapabilities).toHaveBeenCalled());
    expect(engineGroup()).not.toBeInTheDocument();
  });

  it('a failed capabilities call fails closed', async () => {
    service.getCapabilities.mockRejectedValue(new Error('boom'));
    render(withOrg('org_a'));
    await ready();
    await waitFor(() => expect(service.getCapabilities).toHaveBeenCalled());
    expect(engineGroup()).not.toBeInTheDocument();
  });

  it('org switch: capability is re-fetched for the new org and the previous org answer is not shown meanwhile', async () => {
    let resolveB: (v: unknown) => void = () => {};
    service.getCapabilities
      .mockResolvedValueOnce(caps({ engines: ['v1', 'v2'], v2_visible: true }))
      .mockImplementationOnce(() => new Promise((r) => { resolveB = r; }));
    const { rerender } = render(withOrg('org_a'));
    await ready();
    await screen.findByRole('radiogroup', { name: 'Engine' });

    rerender(withOrg('org_b'));
    await waitFor(() => expect(service.getCapabilities).toHaveBeenCalledTimes(2));
    expect(engineGroup()).not.toBeInTheDocument();             // org_b still loading: org_a's answer is gone, not stale
    resolveB(caps({ v2_visible: false }));
    await waitFor(() => expect(service.getCapabilities).toHaveBeenCalledTimes(2));
    expect(engineGroup()).not.toBeInTheDocument();             // org_b may not see v2
  });

  it('newly created org: a fresh active org id triggers its own lookup and gets v2 without any hardcoded id', async () => {
    service.getCapabilities
      .mockResolvedValueOnce(caps({ v2_visible: false }))
      .mockResolvedValueOnce(caps({ engines: ['v1', 'v2'], v2_visible: true }));
    const { rerender } = render(withOrg('personal_u1'));
    await ready();
    await waitFor(() => expect(service.getCapabilities).toHaveBeenCalledTimes(1));
    expect(engineGroup()).not.toBeInTheDocument();
    rerender(withOrg('org_created_a_minute_ago'));
    expect(await screen.findByRole('radiogroup', { name: 'Engine' })).toBeInTheDocument();
    expect(service.getCapabilities).toHaveBeenCalledTimes(2);
  });
});
