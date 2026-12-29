import React, { useSyncExternalStore } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Link from 'next/link';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';

// A real URL store behind the mocked router, so back/forward-style state really lives in the URL.
const url = vi.hoisted(() => {
  const s = { search: '', listeners: new Set<() => void>(), push: [] as string[], replace: [] as string[] };
  const set = (href: string) => { s.search = href.includes('?') ? href.slice(href.indexOf('?')) : ''; s.listeners.forEach((l) => l()); };
  return { s, set };
});
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: (href: string) => { url.s.push.push(href); url.set(href); },
    replace: (href: string) => { url.s.replace.push(href); url.set(href); },
  }),
  useSearchParams: () => {
    const q = useSyncExternalStore((cb) => { url.s.listeners.add(cb); return () => url.s.listeners.delete(cb); }, () => url.s.search, () => url.s.search);
    return new URLSearchParams(q);
  },
}));

const data = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('@/features/ai-pentest/hooks/use-ai-pentest-data', () => ({ useAIPentestData: () => data.value }));

const service = vi.hoisted(() => ({ getTargetCredentials: vi.fn(), testCredential: vi.fn(), addCredential: vi.fn(), launchRun: vi.fn(), getCapabilities: vi.fn() }));
vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: service }));
vi.mock('@/contexts/toast-context', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));
vi.mock('@/features/targets/components/AddCredentialModal', () => ({
  AddCredentialModal: ({ onSave }: { onSave: (d: unknown) => Promise<void> }) => <button type="button" onClick={() => void onSave({ role_name: 'auditor' })}>Save mock login</button>,
}));

import { NewAssessmentFlow } from '@/features/ai-pentest/components/new/NewAssessmentFlow';

const ADMIN = { id: 'c1', role_name: 'admin', auth_type: 'bearer', is_baseline_role: true, is_active: true, validation_status: 'valid' };
const VIEWER = { id: 'c2', role_name: 'viewer', auth_type: 'bearer', is_baseline_role: false, is_active: true, validation_status: 'valid' };
const AUDITOR = { id: 'c3', role_name: 'auditor', auth_type: 'bearer', is_baseline_role: false, is_active: true, validation_status: 'valid' };
const PHRASE = 'CONFIRM PRODUCTION STATE CHANGES';
const TURBO_PHRASE = 'TURBO: NO CAPS, NO APPROVALS, DOMAIN SCOPE ONLY';
const TARGETS = [
  { id: 't1', host: 'api.example.com', is_verified: true },
  { id: 't2', host: 'shop.example.com', is_verified: false },
  { id: 't3', host: 'blog.example.com', is_verified: true },
  { id: 'g1', host: 'group.example.com', is_verified: true, is_group: true },
];

function setData(over: Record<string, unknown> = {}) {
  data.value = { targets: TARGETS, isTargetsLoading: false, targetsMayBeTruncated: false, recentRuns: [], loadError: null, reload: vi.fn(), ...over };
}
const open = (qs = '') => { url.set(`/dashboard/ai-pentest/new${qs}`); return render(<NewAssessmentFlow />); };
const primary = () => document.querySelector('button[aria-describedby="aipf-reason"]') as HTMLButtonElement;
const reasonText = () => document.getElementById('aipf-reason')?.textContent ?? '';

beforeEach(() => {
  setReducedMotion(true);
  url.s.push = []; url.s.replace = []; url.set('/dashboard/ai-pentest/new');
  setData();
  service.getTargetCredentials.mockReset().mockResolvedValue([ADMIN]);
  service.testCredential.mockReset();
  service.addCredential.mockReset().mockResolvedValue(undefined);
  service.launchRun.mockReset().mockResolvedValue(makeRun());
});

describe('step 1: target', () => {
  it('lists assessable targets as choices and hides group rows', () => {
    open();
    expect(screen.getAllByRole('radio').map((r) => (r as HTMLInputElement).value)).toEqual(['t1', 't2', 't3']);
    expect(screen.queryByText('group.example.com')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Needs verification/ })).not.toBeInTheDocument();
  });

  it('says why Continue is not allowed, ties it to the button, and does nothing until a target is chosen', async () => {
    const user = userEvent.setup();
    open();
    expect(reasonText()).toBe('Choose a verified target.');
    expect(primary()).toHaveAttribute('aria-disabled', 'true');
    await user.click(primary());
    expect(url.s.push).toEqual([]);
  });

  it('picking a target writes it to the URL, and Continue moves to step 2 as a new history entry', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('radio', { name: /api\.example\.com/ }));
    expect(url.s.search).toContain('target=t1');
    expect(primary()).toHaveAttribute('aria-disabled', 'false');
    await user.click(primary());
    expect(url.s.push.at(-1)).toContain('step=2');
    expect(await screen.findByRole('heading', { name: 'Act as' })).toBeInTheDocument();
  });

  it('shows the empty state when there are no assessable targets', () => {
    setData({ targets: [TARGETS[3]] });
    open();
    expect(screen.getByText('No verified targets yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Targets' })).toHaveAttribute('href', '/dashboard/targets');
  });

  it('searches the list and shows the truncation note when the list may be cut off', async () => {
    setData({ targetsMayBeTruncated: true });
    open();
    await userEvent.setup().type(screen.getByRole('searchbox', { name: 'Search targets' }), 'blog');
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(screen.getByText(/Showing the first/)).toBeInTheDocument();
  });

  it('shows the last assessed date from real runs', () => {
    setData({ recentRuns: [makeRun({ target_id: 't1', started_at: new Date(Date.now() - 3 * 86_400_000).toISOString() })] });
    open();
    expect(screen.getByText('Last assessed 3d ago')).toBeInTheDocument();
  });

  it('orders targets with the most recently assessed at the top', () => {
    const now = Date.now();
    setData({
      recentRuns: [
        makeRun({ id: 'r1', target_id: 't1', started_at: new Date(now - 2 * 3_600_000).toISOString() }),
        makeRun({ id: 'r2', target_id: 't3', started_at: new Date(now - 20 * 60_000).toISOString() }),
      ],
    });
    open();
    expect(screen.getAllByRole('radio').map((r) => (r as HTMLInputElement).value)).toEqual(['t3', 't1', 't2']);
  });
});

describe('URL state and step guards', () => {
  it('opens at the step in the URL and keeps it on refresh (a fresh render)', async () => {
    open('?target=t1&step=2');
    expect(await screen.findByRole('heading', { name: 'Act as' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'New assessment steps' })).toBeInTheDocument();
  });

  it('a step without a usable target falls back to step 1 and drops the bad target', async () => {
    open('?target=t4&step=3');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Choose a target' })).toBeInTheDocument());
    expect(url.s.replace.at(-1)).not.toContain('target=');
    expect(url.s.replace.at(-1)).toContain('step=1');
  });

  it('invalid params fall back safely', async () => {
    open('?target=%3Cscript%3E&step=99&depth=zzz');
    expect(screen.getByRole('heading', { name: 'Choose a target' })).toBeInTheDocument();
  });

  it('waits for the target list before deciding the step', () => {
    setData({ targets: [], isTargetsLoading: true });
    open('?target=t1&step=2');
    expect(screen.getByLabelText('Loading targets')).toBeInTheDocument();
    expect(url.s.replace).toEqual([]);
  });

  it('a locked target skips step 1 and is shown as a fixed summary', async () => {
    open('?target=t1&lock=1&step=2');
    expect(await screen.findByText('The target is set by the page you came from.')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /api\.example\.com/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/dashboard/targets/t1?tab=ai-pentest');
  });
});

describe('step 2: configure', () => {
  it('checks every saved login by default and lets the user change that', async () => {
    service.getTargetCredentials.mockResolvedValue([ADMIN, VIEWER]);
    const user = userEvent.setup();
    open('?target=t1&step=2');
    const admin = await screen.findByRole('checkbox', { name: /admin/ });
    expect(admin).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /viewer/ })).toBeChecked();
    await user.click(admin);
    expect(admin).not.toBeChecked();
  });

  it('with no saved login it offers the signed-out visitor and Add login, and Review is allowed', async () => {
    service.getTargetCredentials.mockResolvedValue([]);
    open('?target=t1&step=2');
    expect(await screen.findByRole('button', { name: 'Add login' })).toBeInTheDocument();
    expect(screen.getAllByText('Signed-out visitor').length).toBeGreaterThan(0);
    await waitFor(() => expect(primary()).toHaveAttribute('aria-disabled', 'false'));
  });

  it('a load error shows an inline Retry, blocks Review with a reason, and Retry loads the logins', async () => {
    service.getTargetCredentials.mockRejectedValueOnce({ error: { status_code: 500, code: 'INTERNAL_ERROR', detail: 'x' } }).mockResolvedValue([ADMIN]);
    const user = userEvent.setup();
    open('?target=t1&step=2');
    expect(within(await screen.findByRole('alert')).getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(reasonText()).toBe('Saved logins could not be loaded. Retry to continue.');
    expect(primary()).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('checkbox', { name: /admin/ })).toBeChecked();
    await waitFor(() => expect(primary()).toHaveAttribute('aria-disabled', 'false'));
  });

  it('adding a login keeps the current selection and checks only the new login', async () => {
    service.getTargetCredentials.mockResolvedValueOnce([ADMIN, VIEWER]).mockResolvedValue([ADMIN, VIEWER, AUDITOR]);
    const user = userEvent.setup();
    open('?target=t1&step=2');
    await user.click(await screen.findByRole('checkbox', { name: /viewer/ }));
    await user.click(screen.getByRole('button', { name: 'Add login' }));
    await user.click(screen.getByRole('button', { name: 'Save mock login' }));
    expect(await screen.findByRole('checkbox', { name: /auditor/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /admin/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /viewer/ })).not.toBeChecked();
  });

  it('selection survives going to Review and back', async () => {
    service.getTargetCredentials.mockResolvedValue([ADMIN, VIEWER]);
    const user = userEvent.setup();
    open('?target=t1&step=2');
    await user.click(await screen.findByRole('checkbox', { name: /viewer/ }));
    await user.click(primary());
    expect(await screen.findByRole('heading', { name: 'Review' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('checkbox', { name: /viewer/ })).not.toBeChecked();
  });

  // Raised from default 5s: userEvent typing/clicks can exceed 5s under full-suite CPU load.
  it('Allow changes reveals the warning, acknowledge box and exact phrase; read-only clears them', async () => {
    const user = userEvent.setup();
    open('?target=t1&step=2');
    await screen.findByRole('checkbox', { name: /admin/ });
    expect(screen.getByRole('radio', { name: 'Read-only' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Allow changes' }));
    expect(screen.getByText('This can change real data.')).toBeInTheDocument();
    expect(reasonText()).toMatch(/Confirm that the agent may change data/);
    await user.click(screen.getByRole('checkbox', { name: 'I understand the agent may change data' }));
    await user.type(screen.getByPlaceholderText(PHRASE), PHRASE);
    expect(primary()).toHaveAttribute('aria-disabled', 'false');
    await user.click(screen.getByRole('radio', { name: 'Read-only' }));
    await user.click(screen.getByRole('radio', { name: 'Allow changes' }));
    expect(screen.getByRole('checkbox', { name: 'I understand the agent may change data' })).not.toBeChecked();
    expect(screen.getByPlaceholderText(PHRASE)).toHaveValue('');
  }, 20000);

  // Raised from default 5s: userEvent typing/clicks can exceed 5s under full-suite CPU load.
  it('Turbo reveals the no-caps warning and exact typed phrase; switching away clears them', async () => {
    const user = userEvent.setup();
    open('?target=t1&step=2');
    await screen.findByRole('checkbox', { name: /admin/ });
    await user.click(screen.getByRole('radio', { name: 'Turbo' }));
    expect(screen.getByText('Turbo mode — no limits, no approvals.')).toBeInTheDocument();
    expect(screen.getByText(/Target ownership is not verified/)).toBeInTheDocument();
    expect(reasonText()).toMatch(/Accept the Turbo warning/);
    await user.click(screen.getByRole('checkbox', { name: 'I understand Turbo has no caps and auto-approves every step' }));
    await user.type(screen.getByPlaceholderText(TURBO_PHRASE), TURBO_PHRASE);
    expect(primary()).toHaveAttribute('aria-disabled', 'false');
    await user.click(screen.getByRole('radio', { name: 'Read-only' }));
    await user.click(screen.getByRole('radio', { name: 'Turbo' }));
    expect(screen.getByRole('checkbox', { name: 'I understand Turbo has no caps and auto-approves every step' })).not.toBeChecked();
    expect(screen.getByPlaceholderText(TURBO_PHRASE)).toHaveValue('');
  }, 20000);

  it('an unconfirmed or mistyped Turbo phrase still blocks Start', async () => {
    const user = userEvent.setup();
    open('?target=t1&step=2');
    await screen.findByRole('checkbox', { name: /admin/ });
    await user.click(screen.getByRole('radio', { name: 'Turbo' }));
    await user.click(screen.getByRole('checkbox', { name: 'I understand Turbo has no caps and auto-approves every step' }));
    await user.type(screen.getByPlaceholderText(TURBO_PHRASE), 'close enough');
    expect(primary()).toHaveAttribute('aria-disabled', 'true');
  });

  it('thoroughness stays a 1-100 range with captions, and Advanced shows the summary line', async () => {
    open('?target=t1&step=2&depth=40');
    const range = await screen.findByRole('slider', { name: /Thoroughness/ });
    expect(range).toHaveAttribute('min', '1');
    expect(range).toHaveAttribute('max', '100');
    expect(range).toHaveValue('40');
    expect(screen.getByText('steps · Balanced')).toBeInTheDocument();
    expect(screen.getByText('3 tests · 3 excluded paths')).toBeInTheDocument();
  });

  it('has no Preflight section', async () => {
    open('?target=t1&step=2');
    await screen.findByRole('heading', { name: 'Act as' });
    expect(screen.queryByText(/preflight/i)).not.toBeInTheDocument();
  });
});

describe('step 3: review and start', () => {
  it('lists each choice with an Edit link that jumps to the right step', async () => {
    const user = userEvent.setup();
    open('?target=t1&step=3');
    const review = (await screen.findByRole('heading', { name: 'Review' })).closest('section') as HTMLElement;
    expect(within(review).getByText('api.example.com')).toBeInTheDocument();
    expect(await within(review).findByText('admin')).toBeInTheDocument();
    expect(within(review).getByText('25 steps · Balanced')).toBeInTheDocument();
    expect(within(review).getByText('Read-only')).toBeInTheDocument();
    await user.click(within(review).getByRole('button', { name: 'Edit target' }));
    expect(url.s.push.at(-1)).toContain('step=1');
  });

  it('starts with the exact read-only payload the old flow sent, then goes to the run page', async () => {
    const user = userEvent.setup();
    open('?target=t1&step=3');
    await waitFor(() => expect(primary()).toHaveAttribute('aria-disabled', 'false'));
    await user.click(primary());
    await waitFor(() => expect(service.launchRun).toHaveBeenCalledWith({
      target_id: 't1', mode: 'read_only', max_iterations: 25, test_modules: ['api_recon', 'auth_session', 'bola_idor'], roles: ['admin'], scope_excluded: ['/health', '/static/*', '/logout'],
    }));
    await waitFor(() => expect(url.s.push.at(-1)).toBe('/dashboard/ai-pentest/arun_92f3b1c07d4e5a68'));
  });

  it('Turbo start sends confirm_turbo and the exact typed acknowledgement', async () => {
    const user = userEvent.setup();
    open('?target=t1&step=2');
    await screen.findByRole('checkbox', { name: /admin/ });
    await user.click(screen.getByRole('radio', { name: 'Turbo' }));
    await user.click(screen.getByRole('checkbox', { name: 'I understand Turbo has no caps and auto-approves every step' }));
    await user.type(screen.getByPlaceholderText(TURBO_PHRASE), TURBO_PHRASE);
    await user.click(primary());                                   // -> Review
    await waitFor(() => expect(primary()).toHaveAttribute('aria-disabled', 'false'));
    await user.click(primary());                                   // -> Start
    await waitFor(() => expect(service.launchRun).toHaveBeenCalledWith({
      target_id: 't1', mode: 'turbo', max_iterations: 25, test_modules: ['api_recon', 'auth_session', 'bola_idor'],
      roles: ['admin'], scope_excluded: ['/health', '/static/*', '/logout'],
      confirm_turbo: true, turbo_acknowledgement: TURBO_PHRASE,
    }));
  }, 20000);

  it('Run again prefill: depth, tests and scope are used, and the mode stays read-only', async () => {
    const user = userEvent.setup();
    open('?target=t1&step=3&depth=40&modules=sqli&include=/api/*&exclude=/logout');
    await waitFor(() => expect(primary()).toHaveAttribute('aria-disabled', 'false'));
    expect(screen.getAllByText('Read-only').length).toBeGreaterThan(0);
    await user.click(primary());
    await waitFor(() => expect(service.launchRun).toHaveBeenCalledWith({
      target_id: 't1', mode: 'read_only', max_iterations: 40, test_modules: ['sqli'], roles: ['admin'], scope_included: ['/api/*'], scope_excluded: ['/logout'],
    }));
  });

  it('lists what blocks Start, each with a link to the step that fixes it', async () => {
    service.getTargetCredentials.mockRejectedValue({ error: { status_code: 500, code: 'INTERNAL_ERROR', detail: 'x' } });
    const user = userEvent.setup();
    open('?target=t1&step=3');
    const list = (await screen.findByRole('heading', { name: 'Before you can start' })).closest('section') as HTMLElement;
    expect(within(list).getByText('Saved logins could not be loaded. Retry to continue.')).toBeInTheDocument();
    expect(primary()).toHaveAttribute('aria-disabled', 'true');
    await user.click(primary());
    expect(service.launchRun).not.toHaveBeenCalled();
    await user.click(within(list).getByRole('button', { name: 'Go to configure' }));
    expect(url.s.push.at(-1)).toContain('step=2');
  });

  it('a rejected login blocks Start with a reason and a link to change logins', async () => {
    service.testCredential.mockResolvedValue({ success: false, message: 'Token rejected', validation_state: 'INVALID' });
    const user = userEvent.setup();
    open('?target=t1&step=3');
    await waitFor(() => expect(primary()).toHaveAttribute('aria-disabled', 'false'));
    await user.click(screen.getByRole('button', { name: 'Check logins' }));
    expect((await screen.findAllByText(/was rejected/)).length).toBeGreaterThan(0);
    expect(screen.getByText('A selected login was rejected. Fix it or choose another.', { selector: 'span' })).toBeInTheDocument();
    expect(primary()).toHaveAttribute('aria-disabled', 'true');
    await user.click(primary());
    expect(service.launchRun).not.toHaveBeenCalled();
  });

  it('only lists real login checks, never "Not checked" rows', async () => {
    service.testCredential.mockResolvedValue({ success: true, message: 'ok', validation_state: 'VALID' });
    const user = userEvent.setup();
    open('?target=t1&step=3');
    await waitFor(() => expect(primary()).toHaveAttribute('aria-disabled', 'false'));
    await user.click(screen.getByRole('button', { name: 'Check logins' }));
    expect(await screen.findByText('Primary login')).toBeInTheDocument();
    expect(screen.queryByText('Scope rules')).not.toBeInTheDocument();
    expect(screen.queryByText('Not checked')).not.toBeInTheDocument();
  });

  it.each([
    ['validation', { error: { status_code: 422, code: 'VALIDATION_ERROR', detail: 'test_modules: bad' }, message: 'Test modules are not valid.' }, /correct the highlighted errors/i],
    ['4xx', { error: { status_code: 403, code: 'FORBIDDEN', detail: 'No access to this target' }, message: 'No access to this target' }, /access|permission/i],
    ['5xx', { error: { status_code: 502, code: 'INTERNAL_ERROR', detail: 'upstream' } }, /Something went wrong on our side\. Try again\./],
    ['network', { error: { status_code: 0, code: 'NETWORK_ERROR', detail: 'x' } }, /Check your connection and try again\./],
  ])('a %s failure is shown inline above the button, keeps every input, and Try again retries', async (_k, err, expected) => {
    service.launchRun.mockRejectedValueOnce(err).mockResolvedValue(makeRun());
    const user = userEvent.setup();
    open('?target=t1&step=3&depth=40');
    await waitFor(() => expect(primary()).toHaveAttribute('aria-disabled', 'false'));
    await user.click(primary());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(expected);
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(url.s.search).toContain('depth=40');
    expect(screen.getAllByText('40 steps · Balanced').length).toBeGreaterThan(0);
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(service.launchRun).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(url.s.push.at(-1)).toContain('/dashboard/ai-pentest/arun_'));
  });
});

describe('leaving the page', () => {
  it('step 1 has nothing to lose: no browser prompt', () => {
    open();
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
  });

  it('after step 1, closing the tab asks first, and an in-app link asks before leaving', async () => {
    const user = userEvent.setup();
    render(<><Link href="/dashboard/targets">Targets nav</Link><NewAssessmentFlow /></>);
    act(() => url.set('/dashboard/ai-pentest/new?target=t1&step=2'));
    await screen.findByRole('heading', { name: 'Act as' });
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    await user.click(screen.getByRole('link', { name: 'Targets nav' }));
    expect(await screen.findByText('Leave this page?')).toBeInTheDocument();
    expect(url.s.push).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Leave' }));
    expect(url.s.push.at(-1)).toBe('/dashboard/targets');
  });
});

describe('engine selector', () => {
  it('hides the engine selector and summary row when the flag is off', async () => {
    delete process.env.NEXT_PUBLIC_AIP_V2_ENABLED;
    open('?target=t1&step=2');
    await screen.findByRole('heading', { name: 'Act as' });
    expect(screen.queryByRole('radiogroup', { name: 'Engine' })).not.toBeInTheDocument();
    const summary = screen.getByRole('complementary', { name: 'Summary' });
    expect(within(summary).queryByText('Engine')).not.toBeInTheDocument();
  });

  it('shows the engine selector when the flag is on and updates SummaryRows', async () => {
    const prev = process.env.NEXT_PUBLIC_AIP_V2_ENABLED;
    process.env.NEXT_PUBLIC_AIP_V2_ENABLED = '1';
    service.getCapabilities.mockResolvedValue({ engines: ['v1', 'v2'], v2_phase2: true, v2_phase3: false, v2_phase4: false, v2_phase5: false });
    try {
      const user = userEvent.setup();
      open('?target=t1&step=2');
      await screen.findByRole('heading', { name: 'Act as' });
      const group = await screen.findByRole('radiogroup', { name: 'Engine' });
      const summary = screen.getByRole('complementary', { name: 'Summary' });
      expect(within(summary).getByText('Standard (v1)')).toBeInTheDocument();
      await user.click(within(group).getByRole('radio', { name: 'Workflow (v2)' }));
      expect(within(summary).getByText('Workflow (v2)')).toBeInTheDocument();
    } finally {
      if (prev === undefined) delete process.env.NEXT_PUBLIC_AIP_V2_ENABLED;
      else process.env.NEXT_PUBLIC_AIP_V2_ENABLED = prev;
    }
  });

  it.each([
    ['the capabilities call fails', () => service.getCapabilities.mockRejectedValue(new Error('boom'))],
    ['the org may only use v1', () => service.getCapabilities.mockResolvedValue({ engines: ['v1'], v2_phase2: true, v2_phase3: false, v2_phase4: false, v2_phase5: false })],
  ])('fails closed and hides v2 when %s, even with the build flag on', async (_name, arrange) => {
    const prev = process.env.NEXT_PUBLIC_AIP_V2_ENABLED;
    process.env.NEXT_PUBLIC_AIP_V2_ENABLED = '1';
    arrange();
    try {
      open('?target=t1&step=2&engine=v2');
      await screen.findByRole('heading', { name: 'Act as' });
      await waitFor(() => expect(service.getCapabilities).toHaveBeenCalled());
      expect(screen.queryByRole('radiogroup', { name: 'Engine' })).not.toBeInTheDocument();
      expect(within(screen.getByRole('complementary', { name: 'Summary' })).queryByText('Engine')).not.toBeInTheDocument();
    } finally {
      if (prev === undefined) delete process.env.NEXT_PUBLIC_AIP_V2_ENABLED;
      else process.env.NEXT_PUBLIC_AIP_V2_ENABLED = prev;
    }
  });

  it('checks all saved logins at once when Check all logins is clicked', async () => {
    service.getTargetCredentials.mockResolvedValue([ADMIN, VIEWER]);
    service.testCredential.mockResolvedValue({ success: true, validation_state: 'VALID' });
    const user = userEvent.setup();
    open('?target=t1&step=2');
    await screen.findByRole('heading', { name: 'Act as' });

    const checkAllBtn = await screen.findByRole('button', { name: 'Check all logins' });
    await user.click(checkAllBtn);

    await waitFor(() => {
      expect(service.testCredential).toHaveBeenCalledTimes(2);
    });
    expect(service.testCredential).toHaveBeenCalledWith('t1', ADMIN.id);
    expect(service.testCredential).toHaveBeenCalledWith('t1', VIEWER.id);
    expect(await screen.findAllByText('Login works')).toHaveLength(2);
  });
});
