import { describe, expect, it } from 'vitest';
import { buildLaunchPayload, canLaunch, DEFAULT_EXCLUDED_PATHS, DEFAULT_TEST_MODULES, PRODUCTION_CONFIRMATION_PHRASE, TURBO_ACKNOWLEDGEMENT_PHRASE, type LaunchDraft } from '@/features/ai-pentest/utils/launch-payload';
import { buildNewAssessmentHref, parseNewAssessmentParams, runAgainHref } from '@/features/ai-pentest/utils/new-assessment-url';
import { describeLaunchError, getBlockers, isStartAllowed, thoroughnessLabel, type BlockerInput } from '@/features/ai-pentest/utils/new-assessment-flow';
import { makeRun } from './fixtures';

const parse = (qs: string) => parseNewAssessmentParams(new URLSearchParams(qs));

describe('URL state', () => {
  it('reads a valid target, step, depth, tests and scope', () => {
    expect(parse('target=t1&lock=1&step=3&depth=40&modules=sqli,api_recon&include=/api/*&exclude=/logout')).toEqual({
      targetId: 't1', locked: true, step: 3, depth: 40, modules: ['sqli', 'api_recon'], include: ['/api/*'], exclude: ['/logout'], engine: null,
    });
    expect(parse('engine=v2').engine).toBe('v2');
    expect(parse('engine=v1').engine).toBe('v1');
    expect(parse('engine=v9').engine).toBeNull();
  });

  it('falls back safely for missing or invalid params', () => {
    expect(parse('')).toEqual({ targetId: '', locked: false, step: null, depth: null, modules: null, include: null, exclude: null, engine: null });
    const bad = parse('target=../../etc/passwd&step=9&depth=abc&modules=input_validation,business_logic&include=nope');
    expect(bad).toMatchObject({ targetId: '', step: null, depth: null, modules: null, include: [] });
    expect(parse('target=<script>&lock=1').locked).toBe(false);
  });

  it('clamps depth to 1-100 and keeps only offered test modules, once each', () => {
    expect(parse('depth=999').depth).toBe(100);
    expect(parse('depth=0').depth).toBe(1);
    expect(parse('modules=sqli,sqli,priv_esc,evil').modules).toEqual(['sqli', 'priv_esc']);
  });

  it('keeps an explicitly empty scope list different from "not given"', () => {
    expect(parse('exclude=').exclude).toEqual([]);
    expect(parse('').exclude).toBeNull();
    const href = buildNewAssessmentHref({ targetId: 't1', step: 2, exclude: [] });
    expect(parse(href.split('?')[1]).exclude).toEqual([]);
  });

  it('builds a href that parses back to the same values', () => {
    const href = buildNewAssessmentHref({ targetId: 't1', locked: true, step: 2, depth: 25, modules: ['api_recon'], include: ['/a'], exclude: ['/b', '/c'], engine: 'v2' });
    expect(href.startsWith('/dashboard/ai-pentest/new?')).toBe(true);
    expect(parse(href.split('?')[1])).toEqual({ targetId: 't1', locked: true, step: 2, depth: 25, modules: ['api_recon'], include: ['/a'], exclude: ['/b', '/c'], engine: 'v2' });
    expect(buildNewAssessmentHref()).toBe('/dashboard/ai-pentest/new');
  });
});

describe('Run again prefill', () => {
  it('carries target, depth, tests and scope from the run, and never the mode or logins', () => {
    const run = makeRun({ options: { mode: 'allow_state_changes', roles: ['admin'], max_iterations: 40, test_modules: ['sqli'], scope_included: ['/api/*'], scope_excluded: ['/logout'] } });
    const href = runAgainHref(run);
    const q = new URLSearchParams(href.split('?')[1]);
    expect([...q.keys()].sort()).toEqual(['depth', 'exclude', 'include', 'modules', 'step', 'target']);
    expect(href).not.toMatch(/mode|allow|roles|admin|confirm/i);
    expect(parse(href.split('?')[1])).toMatchObject({ targetId: 't1', step: 2, depth: 40, modules: ['sqli'], include: ['/api/*'], exclude: ['/logout'] });
  });

  it('prefills only what the run returned', () => {
    const href = runAgainHref(makeRun({ options: { mode: 'read_only' } }));
    expect(href).toBe('/dashboard/ai-pentest/new?target=t1&step=2');
  });
});

describe('launch payload is unchanged', () => {
  const base: LaunchDraft = {
    targetId: 't1', roles: ['admin'], mode: 'read_only', modules: DEFAULT_TEST_MODULES, maxIterations: 25,
    scopeIncluded: [], scopeExcluded: DEFAULT_EXCLUDED_PATHS, stateChangesAcknowledged: false, typedPhrase: '',
    turboAcknowledged: false, turboTypedPhrase: '',
  };

  it('matches the payload the old dialog sent for the same inputs', () => {
    expect(buildLaunchPayload(base)).toEqual({
      target_id: 't1', mode: 'read_only', max_iterations: 25, test_modules: ['api_recon', 'auth_session', 'bola_idor'], roles: ['admin'], scope_excluded: ['/health', '/static/*', '/logout'],
    });
    expect(buildLaunchPayload({ ...base, roles: [], scopeExcluded: [], scopeIncluded: ['/api/*'], maxIterations: 7 })).toEqual({
      target_id: 't1', mode: 'read_only', max_iterations: 7, test_modules: ['api_recon', 'auth_session', 'bola_idor'], scope_included: ['/api/*'],
    });
    expect(buildLaunchPayload({ ...base, mode: 'allow_state_changes', stateChangesAcknowledged: true, typedPhrase: PRODUCTION_CONFIRMATION_PHRASE })).toMatchObject({
      mode: 'allow_state_changes', confirm_state_changes: true, production_confirmation: 'CONFIRM PRODUCTION STATE CHANGES',
    });
  });

  it('keeps v1 payload byte-for-byte identical and sets engine only for v2', () => {
    const omitted = buildLaunchPayload(base);
    const explicitV1 = buildLaunchPayload({ ...base, engine: 'v1' });
    expect(JSON.stringify(explicitV1)).toBe(JSON.stringify(omitted));
    expect('engine' in explicitV1).toBe(false);

    const v2 = buildLaunchPayload({ ...base, engine: 'v2' });
    expect(v2.engine).toBe('v2');
  });

  it('turbo requires confirm_turbo and the exact typed acknowledgement, and canLaunch enforces it', () => {
    expect(canLaunch({ ...base, mode: 'turbo', turboAcknowledged: false, turboTypedPhrase: TURBO_ACKNOWLEDGEMENT_PHRASE }, true)).toBe(false);
    expect(canLaunch({ ...base, mode: 'turbo', turboAcknowledged: true, turboTypedPhrase: 'close enough' }, true)).toBe(false);
    expect(canLaunch({ ...base, mode: 'turbo', turboAcknowledged: true, turboTypedPhrase: TURBO_ACKNOWLEDGEMENT_PHRASE }, true)).toBe(true);

    expect(buildLaunchPayload({ ...base, mode: 'turbo', turboAcknowledged: true, turboTypedPhrase: TURBO_ACKNOWLEDGEMENT_PHRASE })).toMatchObject({
      mode: 'turbo', confirm_turbo: true, turbo_acknowledgement: TURBO_ACKNOWLEDGEMENT_PHRASE,
    });
    // read_only / allow_state_changes payloads are byte-for-byte unaffected by the new turbo fields
    expect('confirm_turbo' in buildLaunchPayload(base)).toBe(false);
    expect('turbo_acknowledgement' in buildLaunchPayload(base)).toBe(false);
  });
});

describe('blockers explain exactly the existing gate', () => {
  const draft = (over: Partial<LaunchDraft>): LaunchDraft => ({
    targetId: 't1', roles: ['admin'], mode: 'read_only', modules: ['sqli'], maxIterations: 25, scopeIncluded: [], scopeExcluded: [], stateChangesAcknowledged: false, typedPhrase: '',
    turboAcknowledged: false, turboTypedPhrase: '', ...over,
  });

  it('Start is allowed if and only if there are no blockers, for every combination', () => {
    let checked = 0;
    for (const targetId of ['', 't1']) for (const verified of [true, false]) for (const roles of [[], ['admin']]) for (const rolesRequired of [true, false])
      for (const modules of [[], ['sqli']]) for (const mode of ['read_only', 'allow_state_changes'] as const) for (const ack of [true, false])
        for (const phrase of ['', PRODUCTION_CONFIRMATION_PHRASE, 'confirm production state changes']) for (const loginRejected of [true, false])
          for (const loginsLoading of [true, false]) for (const loginsError of [true, false]) {
            const i: BlockerInput = { draft: draft({ targetId, roles, modules, mode, stateChangesAcknowledged: ack, typedPhrase: phrase }), targetVerified: verified, loginsLoading, loginsError, rolesRequired, loginRejected };
            expect(getBlockers(i).length === 0).toBe(isStartAllowed(i));
            if (!loginsLoading && !loginsError) {
              const rolesReady = !rolesRequired || roles.length > 0;
              expect(isStartAllowed(i)).toBe(canLaunch(i.draft, verified) && rolesReady && !loginRejected);
            }
            checked++;
          }
    expect(checked).toBe(2 * 2 * 2 * 2 * 2 * 2 * 2 * 3 * 2 * 2 * 2);
  });

  it('names the step that fixes each blocker', () => {
    const b = getBlockers({ draft: draft({ targetId: '', roles: [], modules: [], mode: 'allow_state_changes' }), targetVerified: false, loginsLoading: false, loginsError: false, rolesRequired: true, loginRejected: true });
    expect(b.map((x) => [x.id, x.step])).toEqual([['target', 1], ['roles', 2], ['modules', 2], ['confirm', 2], ['login-rejected', 3]]);
  });

  it('turbo without the exact typed acknowledgement blocks with a "confirm" reason', () => {
    const b = getBlockers({ draft: draft({ mode: 'turbo', turboAcknowledged: true, turboTypedPhrase: 'nope' }), targetVerified: true, loginsLoading: false, loginsError: false, rolesRequired: false, loginRejected: false });
    expect(b).toEqual([{ id: 'confirm', text: 'Accept the Turbo warning and type the exact phrase to confirm.', step: 2 }]);

    const ok = getBlockers({ draft: draft({ mode: 'turbo', turboAcknowledged: true, turboTypedPhrase: TURBO_ACKNOWLEDGEMENT_PHRASE }), targetVerified: true, loginsLoading: false, loginsError: false, rolesRequired: false, loginRejected: false });
    expect(ok).toEqual([]);
  });

  it('a login load error blocks with a Retry hint instead of silently using all logins', () => {
    const b = getBlockers({ draft: draft({ roles: [] }), targetVerified: true, loginsLoading: false, loginsError: true, rolesRequired: true, loginRejected: false });
    expect(b).toEqual([{ id: 'logins-error', text: 'Saved logins could not be loaded. Retry to continue.', step: 2 }]);
  });
});

describe('launch error mapping', () => {
  it('validation shows the API message', () => {
    expect(describeLaunchError({ error: { status_code: 422, code: 'VALIDATION_ERROR', detail: 'test_modules: unsupported module' }, message: 'bad' })).toMatchObject({ kind: 'validation' });
  });
  it('4xx shows the API message', () => {
    const e = describeLaunchError({ error: { status_code: 403, code: 'FORBIDDEN', detail: 'No access' }, message: 'No access' });
    expect(e.kind).toBe('client');
    expect(e.message.length).toBeGreaterThan(0);
  });
  it('5xx is a fixed message', () => {
    expect(describeLaunchError({ error: { status_code: 503, code: 'INTERNAL_ERROR', detail: 'trace id 9f' } })).toEqual({ kind: 'server', message: 'Something went wrong on our side. Try again.' });
  });
  it('network and timeout failures are a fixed message', () => {
    expect(describeLaunchError({ error: { status_code: 0, code: 'NETWORK_ERROR', detail: 'x' } })).toEqual({ kind: 'network', message: 'Check your connection and try again.' });
    expect(describeLaunchError(new Error('boom')).kind).toBe('network');
  });
});

describe('thoroughness captions', () => {
  it('labels the 1-100 range', () => {
    expect([1, 20, 21, 60, 61, 100].map(thoroughnessLabel)).toEqual(['Quick', 'Quick', 'Balanced', 'Balanced', 'Thorough', 'Thorough']);
  });

  it('includes confirm_target_authorization only for v2 launch payloads', () => {
    const base: LaunchDraft = {
      targetId: 't1',
      roles: [],
      mode: 'read_only',
      modules: ['api_recon'],
      maxIterations: 25,
      scopeIncluded: [],
      scopeExcluded: [],
      stateChangesAcknowledged: false,
      typedPhrase: '',
      turboAcknowledged: false,
      turboTypedPhrase: '',
    };
    const v1 = buildLaunchPayload({ ...base, engine: 'v1' });
    expect(v1.confirm_target_authorization).toBeUndefined();
    const v2 = buildLaunchPayload({ ...base, engine: 'v2' });
    expect(v2.engine).toBe('v2');
    expect(v2.confirm_target_authorization).toBe(true);
  });
});
