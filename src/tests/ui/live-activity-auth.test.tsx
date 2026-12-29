import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import React from 'react';

vi.mock('@/features/ai-pentest/services/ai-pentest.service', () => ({ aiPentestService: {} }));

import { LiveActivityCard } from '@/features/ai-pentest/components/run/LiveActivityCard';
import { describeEvent } from '@/features/ai-pentest/utils/activity-view';
import { classifyAuthEvent, pendingPreflightIds, preflightSummaries, roleLabel } from '@/features/ai-pentest/utils/auth-events';
import type { AgentActivityLog } from '@/features/ai-pentest/types';

// Message and payload shapes copied from a real run (agent_activity_logs, run arun_00df92dbc4fc4d40).
const log = (id: string, over: Partial<AgentActivityLog>): AgentActivityLog => ({
  id, agent_run_id: 'r', timestamp: '2026-01-01T10:00:00', phase: 'p', log_type: 'thought', message: `message ${id}`, ...over,
});
const start = (id: string, n = 3) => log(id, {
  phase: 'Credential Preflight', message: `Starting credential preflight check against target 'https://t' for ${n} configured roles.`, payload: { role_count: n },
});
const login = (id: string, role: string, over: Partial<AgentActivityLog> = {}) => log(id, {
  phase: 'Credential Preflight', log_type: 'action',
  message: `Role '${role}' (basic): Session confirmed active on protected endpoint '/api/kyc' (HTTP 200). Unauthenticated request was properly rejected (HTTP 401).`,
  payload: { role, auth_type: 'basic', status: 'valid', validation_state: 'CONFIRMED_VALID', probe_path: '/api/kyc', is_protected_route: true },
  ...over,
});
const failed = (id: string, role: string) => log(id, {
  phase: 'Credential Preflight', log_type: 'error',
  message: `Role '${role}' (basic): Credential rejected by the target (HTTP 401).`,
  payload: { role, auth_type: 'basic', status: 'failed', validation_state: 'INVALID' },
});
const unauth = (id: string) => log(id, {
  phase: 'Vulnerability Verification', log_type: 'observation',
  message: 'Observation on GET /api/admin/users: HTTP 401 (418.15ms). Protected endpoint properly rejected unauthenticated request with HTTP 401.',
  payload: { is_vulnerable: false, confidence: 'SECURE', vulnerability_title: 'Authentication Enforcement Active' },
});
const card = (logs: readonly AgentActivityLog[], isLive = true) => <LiveActivityCard logs={logs} isLive={isLive} onViewAll={() => undefined} />;

describe('auth event classification (real payloads)', () => {
  it('successful login keeps the role and the login HTTP status, not the unauthenticated one', () => {
    expect(classifyAuthEvent(login('1', 'admin'))).toEqual({ kind: 'login_success', role: 'admin', status: 200 });
  });
  it('failed login carries the backend reason without the role prefix', () => {
    expect(classifyAuthEvent(failed('1', 'partner'))).toMatchObject({ kind: 'login_failed', role: 'partner', status: 401, detail: 'Credential rejected by the target (HTTP 401).' });
  });
  it('unauthenticated rejection is recognised by the backend verdict, with endpoint and status', () => {
    expect(classifyAuthEvent(unauth('1'))).toEqual({ kind: 'unauth_rejected', status: 401, endpoint: '/api/admin/users' });
  });
  it('anything else is not an auth event', () => {
    expect(classifyAuthEvent(log('1', { phase: 'Attack Planning' }))).toBeNull();
    expect(classifyAuthEvent(log('2', { phase: 'Credential Preflight', payload: {} }))).toBeNull();
  });
  it('labels roles consistently', () => {
    expect([roleLabel('admin'), roleLabel('developer'), roleLabel('billing_admin')]).toEqual(['Admin', 'Developer', 'Billing admin']);
  });
});

describe('preflight in progress', () => {
  it('waits until every role has reported, and only while the run is live', () => {
    expect([...pendingPreflightIds([start('s'), login('a', 'admin')], true)]).toEqual(['s']);
    expect(pendingPreflightIds([start('s'), login('a', 'admin')], false).size).toBe(0);
    expect(pendingPreflightIds([start('s', 2), login('a', 'admin'), failed('b', 'partner')], true).size).toBe(0);
  });
});

const events = (kind: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(`[data-event="${kind}"]`));
const one = (kind: string): HTMLElement => {
  expect(events(kind)).toHaveLength(1);
  return events(kind)[0];
};

// Real message shapes from the same run (Executing Mutations / Vulnerability Verification phases).
const DISPATCH = "[TEST DISPATCH] [TEST-0188151ee2] | BROKEN_AUTH — Step 1 | Role 'unauthenticated' → GET /api/admin/users";
const RESULT = '[TEST RESULT: SECURE] [TEST-0188151ee2] | BROKEN_AUTH on GET /api/admin/users | Status: HTTP 401 (418.15ms) | Verdict: Passed — Protected endpoint properly rejected unauthenticated request with HTTP 401.';
const view = (l: AgentActivityLog) => describeEvent(l, classifyAuthEvent(l), false);

describe('event view model (real shapes)', () => {
  it('a test start names the type, role, request and step', () => {
    expect(view(log('1', { phase: 'Executing Mutations', log_type: 'action', message: DISPATCH }))[0]).toMatchObject({
      kind: 'test_started', eyebrow: 'Test started', role: 'Unauthenticated', title: 'Broken auth', method: 'GET', endpoint: '/api/admin/users', detail: 'Step 1', card: true,
    });
  });
  it('a passed test carries status and verdict', () => {
    expect(view(log('1', { phase: 'Vulnerability Verification', log_type: 'observation', message: RESULT }))[0]).toMatchObject({
      kind: 'test_result', tone: 'success', icon: 'check', eyebrow: 'Test passed', status: 401, statusTone: 'success', endpoint: '/api/admin/users',
      detail: 'Passed — Protected endpoint properly rejected unauthenticated request with HTTP 401.',
    });
  });
  it('names attack types readably, keeping acronyms', () => {
    const title = (type: string) => view(log('1', { message: `[TEST RESULT: SECURE] [T] | ${type} on GET /a | Status: HTTP 200 | Verdict: ok` }))[0].title;
    expect([title('BOLA'), title('BFLA'), title('SQLI'), title('BROKEN_AUTH')]).toEqual(['BOLA', 'BFLA', 'SQLi', 'Broken auth']);
  });
  it('maps result states to their own colours', () => {
    const tone = (state: string) => view(log('1', { message: `[TEST RESULT: ${state}] [T] | BOLA on GET /a | Status: HTTP 200 | Reason: r` }))[0].tone;
    expect([tone('INCONCLUSIVE'), tone('ERROR'), tone('NEEDS_FOLLOW_UP'), tone('NOT_APPLICABLE')]).toEqual(['warning', 'danger', 'orange', 'neutral']);
  });
  it('a verified finding is a red bug card with its severity; a follow-up is orange', () => {
    const verified = view(log('1', { log_type: 'finding_poc', message: 'VERIFIED VULNERABLE: [TEST-1] | BFLA on GET /api/admin/users | Severity: HIGH | CWE: CWE-285 | Proof: x' }))[0];
    expect(verified).toMatchObject({ tone: 'danger', icon: 'bug', eyebrow: 'Vulnerability verified · HIGH', title: 'BFLA', endpoint: '/api/admin/users' });
    const follow = view(log('2', { log_type: 'finding_poc', message: 'NEEDS FOLLOW-UP (PoC not reproduced; not a verified proof): [TEST-1] | BFLA on GET /a | Severity: HIGH | x' }))[0];
    expect(follow).toMatchObject({ tone: 'orange', eyebrow: 'Needs follow-up · HIGH' });
  });
  it('responses, requests and discovery are compact lines', () => {
    expect(view(log('1', { message: 'RESPONSE: HTTP 401 (100.71ms) on GET /api/admin/audit-logs' }))[0]).toMatchObject({ card: false, status: 401, statusTone: 'neutral', endpoint: '/api/admin/audit-logs', detail: '100.71 ms' });
    expect(view(log('2', { phase: 'Surface Reconnaissance', message: 'Discovered 6 distinct API routes.' }))[0]).toMatchObject({ card: false, icon: 'network', eyebrow: 'Surface discovery' });
  });
  it('completion is a green card; unknown events keep their own phase as the label', () => {
    expect(view(log('1', { phase: 'Finalizing', message: 'Assessment complete. Verified 0 actionable vulnerability proofs.' }))[0]).toMatchObject({ tone: 'success', icon: 'check-check', title: 'Assessment complete' });
    expect(view(log('2', { phase: 'Something New', message: 'hello' }))[0]).toMatchObject({ card: false, eyebrow: 'Something New', title: 'hello' });
  });
  it('a successful login yields the login and, when the event reports it, the unauthenticated check; nothing is invented', () => {
    const ok = view(login('1', 'admin'));
    expect(ok.map((v) => v.kind)).toEqual(['login_success', 'unauth_rejected']);
    expect(ok[0]).toMatchObject({ role: 'Admin', status: 200, endpoint: '/api/kyc' });
    expect(ok[1]).toMatchObject({ sub: true, status: 401, tone: 'teal' });
    expect(view(login('2', 'admin', { message: "Role 'admin' (basic): Session confirmed active (HTTP 200)." }))).toHaveLength(1);
  });
});

describe('Live activity rendering', () => {
  it('shows a spinner entry while roles authenticate', () => {
    const { container } = render(card([start('s')]));
    expect(one('preflight_start').textContent).toContain('Authenticating 3 roles...');
    expect(container.querySelectorAll('.animate-spin')).toHaveLength(1);
  });
  it('shows success per role with its status, and the unauthenticated rejection as its own entry', () => {
    render(card([start('s', 1), login('a', 'admin')]));
    const row = one('login_success');
    expect(row.textContent).toContain('Admin');
    expect(row.textContent).toContain('authenticated successfully');
    expect(row.textContent).toContain('200 OK');
    const rejected = one('unauth_rejected');
    expect(rejected).not.toBe(row);
    expect(rejected.textContent).toContain('Unauthenticated request rejected');
    expect(rejected.textContent).toContain('401 Unauthorized');
    expect(screen.queryByText(/Authenticating/)).toBeNull();
  });
  it('shows failures with the reason and status', () => {
    render(card([failed('a', 'developer')]));
    const row = one('login_failed');
    for (const text of ['Developer', 'authentication failed', '401 Unauthorized', 'Credential rejected by the target (HTTP 401).']) expect(row.textContent).toContain(text);
  });
  it('shows a rejected unauthenticated request with method, endpoint and status, distinct from a login', () => {
    render(card([unauth('u')]));
    const row = one('unauth_rejected');
    for (const text of ['Authentication rejected', 'Unauthenticated request rejected', 'GET', '/api/admin/users', '401 Unauthorized']) expect(row.textContent).toContain(text);
    expect(events('login_success')).toHaveLength(0);
  });
  it('renders the real test events with their own entries', () => {
    render(card([log('1', { phase: 'Executing Mutations', message: DISPATCH }), log('2', { phase: 'Vulnerability Verification', message: RESULT })]));
    expect(one('test_started').textContent).toContain('Step 1');
    expect(one('test_result').textContent).toContain('Test passed');
  });
  it('leaves every other event in place and in chronological order', () => {
    render(card([log('1', { message: 'first plain event' }), login('2', 'admin'), log('3', { message: 'last plain event' })]));
    const text = screen.getByRole('region').textContent ?? '';
    expect(text.indexOf('first plain event')).toBeLessThan(text.indexOf('authenticated successfully'));
    expect(text.indexOf('authenticated successfully')).toBeLessThan(text.indexOf('last plain event'));
  });
  it('keeps plain endpoint chips in plain messages', () => {
    render(card([log('1', { message: 'probe GET /api/v1/users/{id} done' })]));
    expect(screen.getByText('GET /api/v1/users/{id}').tagName).toBe('CODE');
  });
  it('puts the same timeline structure under every event so the rail stays continuous', () => {
    render(card([log('1', { message: 'plain' }), login('2', 'admin')]));
    for (const row of Array.from(document.querySelectorAll('[data-event]'))) {
      expect(row.className).toContain('group/tl');
      expect(row.className).toContain('sm:grid-cols-[48px_24px_minmax(0,1fr)]');
    }
  });
});

describe('Live activity header', () => {
  it('shows the real event count and the live pill only while the run is live', () => {
    const { rerender } = render(card([log('1', {}), log('2', {})], true));
    expect(screen.getByText('2 events')).toBeTruthy();
    expect(screen.getByText('Live')).toBeTruthy();
    rerender(card([log('1', {})], false));
    expect(screen.getByText('1 event')).toBeTruthy();
    expect(screen.queryByText('Live')).toBeNull();
  });
  it('shows no count for an empty timeline', () => {
    render(card([], false));
    expect(screen.queryByText(/events?$/)).toBeNull();
  });
  it('marks only the newest event of a live run', () => {
    const logs = [log('1', { message: 'older' }), log('2', { message: 'newest' })];
    const { rerender } = render(card(logs, true));
    expect(document.querySelectorAll('.ring-1')).toHaveLength(1);
    rerender(card(logs, false));
    expect(document.querySelectorAll('.ring-1')).toHaveLength(0);
  });
});

const iconOf = (kind: string): SVGElement => one(kind).querySelector('svg') as SVGElement;
const tileOf = (kind: string): HTMLElement => iconOf(kind).parentElement as HTMLElement; // the tinted tile that holds the icon
const complete = () => log('c', { phase: 'Finalizing', message: 'Assessment complete. Verified 0 actionable vulnerability proofs.' });

describe('Live activity motion', () => {
  // A burst of events is revealed one at a time (see the pacing tests), so these tests let the clock run.
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  // React schedules each reveal after the previous render, so let the clock run in small steps.
  const settle = () => { for (let i = 0; i < 30; i++) act(() => { vi.advanceTimersByTime(200); }); };
  it('rows present when the card opens never animate', () => {
    render(card([login('a', 'admin'), failed('b', 'developer')], true));
    expect(document.querySelectorAll('.aip-log-in, .aip-tile-in, .aip-log-flash, .aip-draw-last, .aip-alert-in')).toHaveLength(0);
  });

  it('a login that arrives live slides in, ripples its tile and draws its check', () => {
    const { rerender } = render(card([log('0', {})], true));
    rerender(card([log('0', {}), login('a', 'admin')], true));
    expect(one('login_success').className).toContain('aip-log-in');
    expect(tileOf('login_success').className).toContain('aip-tile-in aip-ripple');
    expect(iconOf('login_success').getAttribute('class')).toContain('aip-draw-last');
  });

  it('chooses the motion from the real event: failure, completion, passed test, test start, authenticating', () => {
    const { rerender } = render(card([log('0', {})], true));
    rerender(card([log('0', {}), failed('f', 'developer'), complete(), log('r', { phase: 'Vulnerability Verification', message: RESULT }),
      log('d', { phase: 'Executing Mutations', message: DISPATCH }), start('s')], true));
    settle();
    expect(iconOf('login_failed').getAttribute('class')).toContain('aip-alert-in');
    expect(tileOf('login_failed').className).toContain('aip-ripple');
    expect(iconOf('complete').getAttribute('class')).toContain('aip-draw-all');
    expect(iconOf('test_result').getAttribute('class')).toContain('aip-draw-last');
    expect(tileOf('test_started').className).toContain('aip-tile-in');
    expect(tileOf('test_started').className).not.toContain('aip-ripple');
    expect(iconOf('test_started').getAttribute('class')).not.toMatch(/aip-draw|aip-alert/);
    expect(iconOf('preflight_start').getAttribute('class')).toContain('animate-spin');
    expect(tileOf('preflight_start').className).toContain('aip-tile-in');
  });

  it('highlights only the newest event of a live run, and no event of a finished one', () => {
    const { rerender } = render(card([log('0', {})], true));
    rerender(card([log('0', {}), login('a', 'admin'), unauth('u')], true));
    settle();
    const flashed = document.querySelectorAll('.aip-log-flash');
    expect(flashed).toHaveLength(1);
    expect(flashed[0].closest('[data-event]')?.getAttribute('data-event')).toBe('unauth_rejected');
    const finished = render(card([log('x', {})], false));
    finished.rerender(card([log('x', {}), login('y', 'admin')], false));
    expect(finished.container.querySelectorAll('.aip-log-flash')).toHaveLength(0);
  });

  it('does not replay: earlier rows keep their elements and lose no class when later events arrive', () => {
    const { rerender } = render(card([log('0', {})], true));
    rerender(card([log('0', {}), login('a', 'admin')], true));
    const row = one('login_success');
    const classes = row.className;
    rerender(card([log('0', {}), login('a', 'admin'), unauth('u')], true));
    expect(one('login_success')).toBe(row);
    expect(row.className).toBe(classes);
  });

  it('every animation is declared only under prefers-reduced-motion: no-preference', () => {
    const css = readFileSync('src/features/ai-pentest/run-page.css', 'utf8');
    const guard = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(guard).toBeGreaterThan(-1);
    expect(css.slice(0, guard)).not.toMatch(/aipl-/);
    for (const name of ['aipl-in', 'aipl-flash', 'aipl-tile', 'aipl-ripple', 'aipl-draw', 'aipl-alert']) expect(css.slice(guard)).toContain(`@keyframes ${name}`);
  });

  it('only transform, opacity, box-shadow and stroke offset are animated, so layout never shifts', () => {
    const css = readFileSync('src/features/ai-pentest/run-page.css', 'utf8');
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)'));
    const frames = block.match(/@keyframes aipl-[\w-]+ \{(?:[^{}]|\{[^{}]*\})*\}/g) ?? [];
    expect(frames).toHaveLength(7); // + aipl-twinkle (opacity only)
    for (const frame of frames) expect(frame).not.toMatch(/\b(width|height|margin|padding|top|left|right|bottom|font-size)\s*:/);
  });
});

describe('Live activity typography', () => {
  it('role names, titles and endpoints are heavier; timestamps stay subtle', () => {
    render(card([login('a', 'admin', { message: "Role 'admin' (basic): Session confirmed active (HTTP 200)." }), unauth('u')]));
    const role = one('login_success').querySelector('strong') as HTMLElement;
    expect(role.className).toContain('font-bold');
    expect(role.nextElementSibling?.className).toContain('font-semibold');
    expect(one('unauth_rejected').querySelector('code.font-mono.font-medium')?.className).toContain('text-[11px]');
    const time = document.querySelector('time') as HTMLElement;
    expect(time.className).toContain('text-[var(--text-muted)]');
    expect(time.className).not.toMatch(/font-(medium|semibold|bold)/);
  });
  it('compact log messages are medium weight and keep their sizes', () => {
    render(card([log('1', { phase: 'Surface Reconnaissance', message: 'Discovered 6 distinct API routes.' })]));
    const message = screen.getByText('Discovered 6 distinct API routes.');
    expect(message.className).toContain('font-medium');
    expect(document.querySelector('[data-event]')?.parentElement?.innerHTML).toContain('text-xs');
  });
});

describe('Live activity pacing', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const step = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  const msg = (n: number) => log(`m${n}`, { message: `event ${n}` });
  const seen = () => [1, 2, 3, 4, 5, 6].filter((n) => screen.queryByText(`event ${n}`)).map(String).join('');

  it('reveals a burst one event at a time, in order', () => {
    const { rerender } = render(card([msg(1)], true));
    rerender(card([msg(1), msg(2), msg(3), msg(4)], true));
    expect(seen()).toBe('1');
    step(160);
    expect(seen()).toBe('12');
    step(160);
    expect(seen()).toBe('123');
    step(160);
    expect(seen()).toBe('1234');
  });

  it('shows a single new event at once', () => {
    const { rerender } = render(card([msg(1)], true));
    rerender(card([msg(1), msg(2)], true));
    expect(seen()).toBe('12');
  });

  it('does not hold anything back when the run is not live', () => {
    const { rerender } = render(card([msg(1)], false));
    rerender(card([msg(1), msg(2), msg(3), msg(4)], false));
    expect(seen()).toBe('1234');
  });

  it('shows another run\'s list at once', () => {
    const { rerender } = render(card([msg(1)], true));
    rerender(card([msg(5), msg(6), log('x', { message: 'event 4' })], true));
    expect(screen.queryByText('event 5')).toBeTruthy();
    expect(screen.queryByText('event 6')).toBeTruthy();
    expect(screen.queryByText('event 4')).toBeTruthy();
  });

  it('speeds up a long backlog so the view does not lag behind the run', () => {
    const many = Array.from({ length: 13 }, (_, i) => msg(i + 1));
    const { rerender } = render(card([many[0]], true));
    rerender(card(many, true));
    for (let i = 0; i < 6; i++) step(50); // a long backlog: six events in 300ms
    expect(screen.getByText('event 7')).toBeTruthy();
    expect(screen.queryByText('event 8')).toBeNull();
    step(160); // the backlog is now short: back to the normal step
    expect(screen.getByText('event 8')).toBeTruthy();
    expect(screen.queryByText('event 9')).toBeNull();
  });

  it('keeps the count in step with what is on screen and nothing is lost in the end', () => {
    const { rerender } = render(card([msg(1)], true));
    rerender(card([msg(1), msg(2), msg(3), msg(4)], true));
    expect(screen.getByText('1 event')).toBeTruthy();
    step(160);
    expect(screen.getByText('2 events')).toBeTruthy();
    for (let i = 0; i < 20; i++) step(200);
    expect(screen.getByText('4 events')).toBeTruthy();
    expect(seen()).toBe('1234');
  });

  it('a new event arriving mid-burst joins the end of the queue, still in order', () => {
    const { rerender } = render(card([msg(1)], true));
    rerender(card([msg(1), msg(2), msg(3), msg(4)], true));
    step(160);
    rerender(card([msg(1), msg(2), msg(3), msg(4), msg(5)], true));
    for (let i = 0; i < 30; i++) step(200);
    const text = screen.getByRole('region').textContent ?? '';
    const at = [1, 2, 3, 4, 5].map((n) => text.indexOf(`event ${n}`));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(seen()).toBe('12345');
  });
});


// ── Preflight summary: celebrate only when every role is confirmed (HTTP 200) ──────────────────────────────
const done = (id: string, valid: number, blocked = 0) => log(id, {
  phase: 'Surface Reconnaissance', message: `Preflight complete. Confirmed valid: admin, partner, developer`,
  payload: { valid_count: valid, inconclusive_count: 0, blocked_count: blocked },
});
const ALL_OK = [start('s'), login('a', 'admin'), unauth('u1'), login('b', 'partner'), login('c', 'developer'), done('d', 3)];

describe('preflight summary', () => {
  it('confirms every role only from a valid login that carries HTTP 200', () => {
    const summary = preflightSummaries(ALL_OK).get('d');
    expect(summary).toMatchObject({ total: 3, confirmed: 3, allConfirmed: true });
    expect(summary?.roles.map((r) => r.role)).toEqual(['admin', 'partner', 'developer']);
  });
  it('is not a success when a role failed', () => {
    const s = preflightSummaries([start('s'), login('a', 'admin'), failed('b', 'partner'), login('c', 'developer'), done('d', 2, 1)]).get('d');
    expect(s).toMatchObject({ total: 3, confirmed: 2, allConfirmed: false });
  });
  it('is not a success when a valid login lacks HTTP 200 or a role never reported', () => {
    const no200 = login('a', 'admin', { message: "Role 'admin' (basic): Session confirmed active on protected endpoint '/api/kyc'." });
    expect(preflightSummaries([start('s', 1), no200, done('d', 1)]).get('d')).toMatchObject({ confirmed: 0, allConfirmed: false });
    expect(preflightSummaries([start('s'), login('a', 'admin'), done('d', 1)]).get('d')).toMatchObject({ total: 3, confirmed: 1, allConfirmed: false });
  });
  it('a login from an earlier preflight never counts toward a later one', () => {
    const s = preflightSummaries([start('s1', 1), login('a', 'admin'), done('d1', 1), start('s2', 1), done('d2', 1)]);
    expect(s.get('d2')).toMatchObject({ confirmed: 0, allConfirmed: false });
  });
  it('an unauthenticated 401 never makes a role count as logged in', () => {
    expect(preflightSummaries([start('s', 1), unauth('u'), done('d', 1)]).get('d')?.confirmed).toBe(0);
  });
});

describe('preflight summary card', () => {
  afterEach(() => { document.body.innerHTML = ''; });
  it('celebrates with every role listed once all three are confirmed', () => {
    render(card(ALL_OK, false));
    const el = one('preflight_all_ok');
    expect(el.textContent).toContain('Congratulations! All roles logged in successfully!');
    expect(Array.from(el.querySelectorAll('[data-role-outcome="confirmed"]')).map((n) => n.textContent)).toEqual([
      'Admin — Login successful', 'Partner — Login successful', 'Developer — Login successful']);
    expect(el.textContent).toContain('3/3 roles authenticated successfully. Ready to start the security assessment!');
  });
  it('keeps the unauthenticated 401 rejection as its own security check', () => {
    render(card(ALL_OK, false));
    expect(events('unauth_rejected').length).toBeGreaterThan(0);
    expect(one('preflight_all_ok').textContent).not.toContain('401');
  });
  it('warns instead of claiming success when a role failed', () => {
    render(card([start('s'), login('a', 'admin'), failed('b', 'partner'), login('c', 'developer'), done('d', 2, 1)], false));
    expect(events('preflight_all_ok')).toHaveLength(0);
    const el = one('preflight_partial');
    expect(el.textContent).toContain('Not all roles could be authenticated');
    expect(el.textContent).toContain('Partner — Login failed (HTTP 401)');
    expect(el.textContent).toContain('2/3 roles authenticated.');
    expect(el.textContent).not.toContain('Congratulations');
  });
  it('shows the plain completion line while the role results are not yet known', () => {
    render(card([done('d', 3)], false));
    expect(events('preflight_all_ok')).toHaveLength(0);
  });
  it('never shows credential material', () => {
    const secret = login('a', 'admin', { payload: { role: 'admin', status: 'valid', probe_path: '/api/kyc', password: 'hunter2', token: 'tok-SECRET-123', cookie: 'sid=abc' } });
    render(card([start('s', 1), secret, done('d', 1)], false));
    const text = document.body.textContent ?? '';
    for (const leaked of ['hunter2', 'tok-SECRET-123', 'sid=abc']) expect(text).not.toContain(leaked);
  });
});
